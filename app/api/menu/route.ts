import { NextResponse } from "next/server";

import { getFavoriteRecipesMenu, MealieConfigurationError } from "@/lib/mealie";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const menu = await getFavoriteRecipesMenu();
    return NextResponse.json(menu);
  } catch (error) {
    if (error instanceof MealieConfigurationError) {
      return NextResponse.json(
        { error: error.message },
        {
          status: 500,
        },
      );
    }

    return NextResponse.json(
      { error: "Failed to load favorite recipes from Mealie." },
      {
        status: 502,
      },
    );
  }
}

