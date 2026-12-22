import "server-only";

const IMAGE_FRAGMENT = /* GraphQL */ `
  fragment ImageFields on Image {
    url
    altText
    width
    height
  }
`;

const MONEY_FRAGMENT = /* GraphQL */ `
  fragment MoneyFields on MoneyV2 {
    amount
    currencyCode
  }
`;

const PRODUCT_CARD_FRAGMENT = /* GraphQL */ `
  fragment ProductCardFields on Product {
    id
    handle
    title
    availableForSale
    productType
    vendor
    tags
    priceRange {
      minVariantPrice {
        ...MoneyFields
      }
      maxVariantPrice {
        ...MoneyFields
      }
    }
    compareAtPriceRange {
      minVariantPrice {
        ...MoneyFields
      }
      maxVariantPrice {
        ...MoneyFields
      }
    }
    featuredImage {
      ...ImageFields
    }
    images(first: 2) {
      edges {
        node {
          ...ImageFields
        }
      }
    }
    variants(first: 1) {
      edges {
        node {
          id
          title
          availableForSale
          price {
            ...MoneyFields
          }
          compareAtPrice {
            ...MoneyFields
          }
        }
      }
    }
  }
`;

const PRODUCT_DETAIL_FRAGMENT = /* GraphQL */ `
  fragment ProductDetailFields on Product {
    id
    handle
    title
    description
    availableForSale
    productType
    vendor
    seo {
      title
      description
    }
    options {
      id
      name
      values
    }
    priceRange {
      minVariantPrice {
        ...MoneyFields
      }
      maxVariantPrice {
        ...MoneyFields
      }
    }
    compareAtPriceRange {
      minVariantPrice {
        ...MoneyFields
      }
      maxVariantPrice {
        ...MoneyFields
      }
    }
    featuredImage {
      ...ImageFields
    }
    images(first: 20) {
      edges {
        node {
          ...ImageFields
        }
      }
    }
    variants(first: 100) {
      edges {
        node {
          id
          title
          availableForSale
          selectedOptions {
            name
            value
          }
          price {
            ...MoneyFields
          }
          compareAtPrice {
            ...MoneyFields
          }
          image {
            ...ImageFields
          }
        }
      }
    }
  }
`;

const CART_FRAGMENT = /* GraphQL */ `
  fragment CartFields on Cart {
    id
    checkoutUrl
    totalQuantity
    cost {
      subtotalAmount {
        ...MoneyFields
      }
    }
    lines(first: 100) {
      edges {
        node {
          id
          quantity
          cost {
            totalAmount {
              ...MoneyFields
            }
          }
          merchandise {
            ... on ProductVariant {
              id
              title
              image {
                ...ImageFields
              }
              product {
                id
                handle
                title
                featuredImage {
                  ...ImageFields
                }
              }
            }
          }
        }
      }
    }
  }
`;

function getShopifyConfig() {
  const rawDomain = process.env.SHOPIFY_STORE_DOMAIN?.trim();
  const storefrontToken = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN?.trim();
  const apiVersion = process.env.SHOPIFY_API_VERSION?.trim() || "2026-10";

  if (!rawDomain || !storefrontToken) {
    throw new Error(
      "Missing required Shopify server configuration in environment variables."
    );
  }

  const domain = rawDomain
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");

  return {
    endpoint: `https://${domain}/api/${apiVersion}/graphql.json`,
    storefrontToken,
  };
}

/**
 * Execute a server-side GraphQL request against the Shopify Storefront API.
 */
async function shopifyFetch({
  query,
  variables = {},
  cache,
  revalidate = 60,
  tags,
}) {
  const { endpoint, storefrontToken } = getShopifyConfig();

  const fetchOptions = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": storefrontToken,
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(10_000),
  };

  if (cache) {
    fetchOptions.cache = cache;
  } else {
    fetchOptions.next = {
      revalidate,
      ...(tags?.length ? { tags } : {}),
    };
  }

  const response = await fetch(endpoint, fetchOptions);

  if (!response.ok) {
    throw new Error(`Shopify Storefront API request failed (${response.status}).`);
  }

  const payload = await response.json();

  if (payload.errors?.length) {
    const messages = payload.errors
      .map((err) => err?.message || "Unknown GraphQL error")
      .join("; ");
    throw new Error(`Shopify Storefront GraphQL error: ${messages}`);
  }

  return payload.data;
}

function removeEdgesAndNodes(connection) {
  if (!connection?.edges) return [];
  return connection.edges.map((edge) => edge.node).filter(Boolean);
}

function normalizeProduct(product) {
  if (!product) return null;

  return {
    ...product,
    images: removeEdgesAndNodes(product.images),
    variants: removeEdgesAndNodes(product.variants),
  };
}

function normalizeCart(cart) {
  if (!cart) return null;

  const lines = removeEdgesAndNodes(cart.lines).map((line) => ({
    id: line.id,
    quantity: line.quantity,
    cost: line.cost,
    merchandise: {
      ...line.merchandise,
      image:
        line.merchandise?.image ||
        line.merchandise?.product?.featuredImage ||
        null,
    },
  }));

  return {
    id: cart.id,
    checkoutUrl: cart.checkoutUrl,
    totalQuantity: cart.totalQuantity ?? 0,
    cost: cart.cost,
    lines,
  };
}

/**
 * Retrieve shop metadata (name, description) for storefront branding.
 */
export async function getShopInfo() {
  const query = /* GraphQL */ `
    query ShopInfo {
      shop {
        name
        description
      }
    }
  `;

  const data = await shopifyFetch({
    query,
    revalidate: 300,
    tags: ["shop"],
  });

  const shop = data?.shop || { name: "Catalyst Store", description: "" };
  const name = process.env.SHOPIFY_STORE_NAME?.trim() || "Catalyst Store";

  return {
    ...shop,
    name,
  };
}

const EMPTY_PAGE_INFO = {
  hasNextPage: false,
  hasPreviousPage: false,
  startCursor: null,
  endCursor: null,
};

function buildPaginationVariables({
  first = 12,
  after = null,
  last = null,
  before = null,
}) {
  const isBackward = Boolean(before);
  const pageSize = isBackward ? last || first : first;

  return {
    first: isBackward ? null : pageSize,
    after: isBackward ? null : after || null,
    last: isBackward ? pageSize : null,
    before: isBackward ? before : null,
  };
}

/**
 * List products with optional search query, sorting, and forward/backward cursor pagination.
 */
export async function getProducts({
  first = 12,
  after = null,
  last = null,
  before = null,
  sortKey = "CREATED_AT",
  reverse = true,
  query: searchQuery = "",
} = {}) {
  const paginationVars = buildPaginationVariables({
    first,
    after,
    last,
    before,
  });

  const query = /* GraphQL */ `
    ${IMAGE_FRAGMENT}
    ${MONEY_FRAGMENT}
    ${PRODUCT_CARD_FRAGMENT}
    query GetProducts(
      $first: Int
      $after: String
      $last: Int
      $before: String
      $sortKey: ProductSortKeys
      $reverse: Boolean
      $query: String
    ) {
      products(
        first: $first
        after: $after
        last: $last
        before: $before
        sortKey: $sortKey
        reverse: $reverse
        query: $query
      ) {
        pageInfo {
          hasNextPage
          hasPreviousPage
          startCursor
          endCursor
        }
        edges {
          cursor
          node {
            ...ProductCardFields
          }
        }
      }
    }
  `;

  const data = await shopifyFetch({
    query,
    variables: {
      ...paginationVars,
      sortKey,
      reverse,
      query: searchQuery || null,
    },
    revalidate: 60,
    tags: ["products"],
  });

  const connection = data?.products;
  return {
    products: removeEdgesAndNodes(connection).map(normalizeProduct),
    pageInfo: connection?.pageInfo || EMPTY_PAGE_INFO,
  };
}

/**
 * Fetch a single product and all variants/options by its handle.
 */
export async function getProductByHandle(handle) {
  if (!handle) return null;

  const query = /* GraphQL */ `
    ${IMAGE_FRAGMENT}
    ${MONEY_FRAGMENT}
    ${PRODUCT_DETAIL_FRAGMENT}
    query GetProductByHandle($handle: String!) {
      product(handle: $handle) {
        ...ProductDetailFields
      }
    }
  `;

  const data = await shopifyFetch({
    query,
    variables: { handle },
    revalidate: 60,
    tags: [`product:${handle}`],
  });

  return normalizeProduct(data?.product);
}

/**
 * Fetch Shopify-native related product recommendations for a product ID.
 */
export async function getProductRecommendations(productId) {
  if (!productId) return [];

  const query = /* GraphQL */ `
    ${IMAGE_FRAGMENT}
    ${MONEY_FRAGMENT}
    ${PRODUCT_CARD_FRAGMENT}
    query GetProductRecommendations($productId: ID!) {
      productRecommendations(productId: $productId) {
        ...ProductCardFields
      }
    }
  `;

  const data = await shopifyFetch({
    query,
    variables: { productId },
    revalidate: 120,
  });

  return (data?.productRecommendations || []).map(normalizeProduct);
}

/**
 * Lightweight handle-only query for sitemap generation.
 */
export async function getSitemapHandles({ first = 100 } = {}) {
  const query = /* GraphQL */ `
    query GetSitemapHandles($first: Int!) {
      products(first: $first) {
        edges {
          node {
            handle
          }
        }
      }
    }
  `;

  const data = await shopifyFetch({
    query,
    variables: { first },
    revalidate: 300,
    tags: ["products"],
  });

  return {
    productHandles: removeEdgesAndNodes(data?.products).map((p) => p.handle),
  };
}

function assertNoUserErrors(userErrors) {
  if (userErrors?.length) {
    const message = userErrors
      .map((err) => err?.message || "Cart operation failed")
      .join("; ");
    const error = new Error(message);
    error.isCartNotFound = userErrors.some(
      (err) =>
        err?.field?.includes("cartId") ||
        /cart.*(does not exist|not found|expired)/i.test(err?.message || "")
    );
    throw error;
  }
}

/**
 * Create a new Shopify cart, optionally seeded with initial line items.
 */
export async function createCart(lines = []) {
  const query = /* GraphQL */ `
    ${IMAGE_FRAGMENT}
    ${MONEY_FRAGMENT}
    ${CART_FRAGMENT}
    mutation CartCreate($input: CartInput!) {
      cartCreate(input: $input) {
        cart {
          ...CartFields
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  const data = await shopifyFetch({
    query,
    variables: {
      input: {
        lines: lines.map((line) => ({
          merchandiseId: line.merchandiseId,
          quantity: line.quantity ?? 1,
        })),
      },
    },
    cache: "no-store",
  });

  assertNoUserErrors(data?.cartCreate?.userErrors);
  return normalizeCart(data?.cartCreate?.cart);
}

/**
 * Retrieve an existing Shopify cart by ID. Returns null if expired or completed.
 */
export async function getCart(cartId) {
  if (!cartId) return null;

  const query = /* GraphQL */ `
    ${IMAGE_FRAGMENT}
    ${MONEY_FRAGMENT}
    ${CART_FRAGMENT}
    query GetCart($cartId: ID!) {
      cart(id: $cartId) {
        ...CartFields
      }
    }
  `;

  const data = await shopifyFetch({
    query,
    variables: { cartId },
    cache: "no-store",
  });

  return normalizeCart(data?.cart);
}

/**
 * Add line items to an existing Shopify cart.
 */
export async function addToCart(cartId, lines) {
  const query = /* GraphQL */ `
    ${IMAGE_FRAGMENT}
    ${MONEY_FRAGMENT}
    ${CART_FRAGMENT}
    mutation CartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
      cartLinesAdd(cartId: $cartId, lines: $lines) {
        cart {
          ...CartFields
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  const data = await shopifyFetch({
    query,
    variables: {
      cartId,
      lines: lines.map((line) => ({
        merchandiseId: line.merchandiseId,
        quantity: line.quantity ?? 1,
      })),
    },
    cache: "no-store",
  });

  assertNoUserErrors(data?.cartLinesAdd?.userErrors);
  return normalizeCart(data?.cartLinesAdd?.cart);
}

/**
 * Update quantities for existing line items in a Shopify cart.
 */
export async function updateCartLines(cartId, lines) {
  const query = /* GraphQL */ `
    ${IMAGE_FRAGMENT}
    ${MONEY_FRAGMENT}
    ${CART_FRAGMENT}
    mutation CartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
      cartLinesUpdate(cartId: $cartId, lines: $lines) {
        cart {
          ...CartFields
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  const data = await shopifyFetch({
    query,
    variables: {
      cartId,
      lines: lines.map((line) => ({
        id: line.id,
        quantity: line.quantity,
      })),
    },
    cache: "no-store",
  });

  assertNoUserErrors(data?.cartLinesUpdate?.userErrors);
  return normalizeCart(data?.cartLinesUpdate?.cart);
}

/**
 * Remove line items from a Shopify cart.
 */
export async function removeFromCart(cartId, lineIds) {
  const query = /* GraphQL */ `
    ${IMAGE_FRAGMENT}
    ${MONEY_FRAGMENT}
    ${CART_FRAGMENT}
    mutation CartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
      cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
        cart {
          ...CartFields
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  const data = await shopifyFetch({
    query,
    variables: { cartId, lineIds },
    cache: "no-store",
  });

  assertNoUserErrors(data?.cartLinesRemove?.userErrors);
  return normalizeCart(data?.cartLinesRemove?.cart);
}
