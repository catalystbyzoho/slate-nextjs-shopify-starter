import Link from "next/link";

export function StorefrontLink({ prefetch = false, ...props }) {
  return <Link prefetch={prefetch} {...props} />;
}
