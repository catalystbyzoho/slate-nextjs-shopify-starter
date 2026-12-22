import { Noto_Serif, Public_Sans } from "next/font/google";
import "./globals.css";
import { getShopInfo } from "@/lib/shopify";
import { getSiteOrigin } from "@/lib/site-origin";
import { CartProvider } from "@/components/cart/CartProvider";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("theme");var d=t!=="light";document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

const notoSerif = Noto_Serif({
  variable: "--font-noto-serif",
  subsets: ["latin"],
});

const publicSans = Public_Sans({
  variable: "--font-public-sans",
  subsets: ["latin"],
});

export async function generateMetadata() {
  const metadataBase = new URL(getSiteOrigin());
  const fallbackDescription =
    "Modern headless Shopify storefront built with Next.js and shadcn/ui.";

  try {
    const shop = await getShopInfo();
    const title = shop.name || "Catalyst Store";
    const description = shop.description || fallbackDescription;

    return {
      metadataBase,
      title: {
        default: title,
        template: `%s | ${title}`,
      },
      description,
      openGraph: {
        type: "website",
        siteName: title,
        title,
        description,
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
      },
    };
  } catch {
    return {
      metadataBase,
      title: "Catalyst Store",
      description: fallbackDescription,
    };
  }
}

export default async function RootLayout({ children }) {
  let shop = { name: "Catalyst Store", description: "" };
  try {
    shop = await getShopInfo();
  } catch {
    // Fallback to default branding when Shopify is unreachable
  }

  return (
    <html
      lang="en"
      dir={process.env.NEXT_PUBLIC_LOCALE_DIR === "rtl" ? "rtl" : "ltr"}
      suppressHydrationWarning
      className={`dark ${notoSerif.variable} ${publicSans.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="storefront-canvas flex min-h-full flex-col">
        <CartProvider>
          <SiteHeader shopName={shop.name} />
          <main className="flex-1">{children}</main>
          <SiteFooter
            shopName={shop.name}
            shopDescription={shop.description}
          />
          <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
