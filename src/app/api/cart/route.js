import { NextResponse } from "next/server";
import { getServerCart } from "@/lib/cart";

export async function GET() {
  const cart = await getServerCart();
  return NextResponse.json(
    { cart },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, private",
      },
    }
  );
}
