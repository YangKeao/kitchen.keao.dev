import "server-only";

export class MealieConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MealieConfigurationError";
  }
}

type MealieRating = {
  recipeId: string;
  rating: number | null;
  isFavorite: boolean;
};

type MealieFavoritesResponse = {
  ratings: MealieRating[];
};

type MealieTag = {
  id: string;
  name: string;
  slug: string;
};

type MealieRecipeSummary = {
  id: string;
  name: string;
  slug: string;
  description: string;
  orgURL: string | null;
  tags: MealieTag[] | null;
};

type MealiePaginatedResponse<T> = {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
  items: T[];
  next?: string | null;
  previous?: string | null;
};

export type MenuRecipe = {
  id: string;
  name: string;
  slug: string;
  description: string;
  orgURL: string | null;
};

export type MenuSection = {
  id: string;
  name: string;
  slug: string;
  recipes: MenuRecipe[];
};

export type FavoriteRecipesMenu = {
  sections: MenuSection[];
  totalRecipes: number;
  generatedAt: string;
};

const collator = new Intl.Collator("zh-Hans-CN", {
  numeric: true,
  sensitivity: "base",
});

function getMealieConfig() {
  const baseUrl = process.env.MEALIE_BASE_URL?.trim();
  const token = process.env.MEALIE_API_TOKEN?.trim();

  if (!baseUrl || !token) {
    throw new MealieConfigurationError(
      "缺少 Mealie 配置。请设置 MEALIE_BASE_URL 和 MEALIE_API_TOKEN。",
    );
  }

  return {
    baseUrl: baseUrl.replace(/\/+$/, ""),
    token,
  };
}

function getTagBlacklist() {
  return new Set(
    (process.env.MEALIE_TAG_BLACKLIST ?? "")
      .split(",")
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean),
  );
}

async function mealieFetch<T>(
  path: string,
  searchParams?: Record<string, string>,
): Promise<T> {
  const { baseUrl, token } = getMealieConfig();
  const url = new URL(`${baseUrl}${path}`);

  if (searchParams) {
    for (const [key, value] of Object.entries(searchParams)) {
      url.searchParams.set(key, value);
    }
  }

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Mealie request failed with status ${response.status} for ${path}`);
  }

  return (await response.json()) as T;
}

async function fetchFavoriteRecipeIds() {
  const response = await mealieFetch<MealieFavoritesResponse>("/api/users/self/favorites");

  return new Set(
    response.ratings
      .filter((rating) => rating.isFavorite)
      .map((rating) => rating.recipeId),
  );
}

async function fetchAllRecipes() {
  const recipes: MealieRecipeSummary[] = [];
  let page = 1;
  let totalPages = 1;

  do {
    const response = await mealieFetch<MealiePaginatedResponse<MealieRecipeSummary>>(
      "/api/recipes",
      {
        orderBy: "name",
        orderDirection: "asc",
        page: String(page),
        perPage: "100",
      },
    );

    recipes.push(...response.items);
    totalPages = response.total_pages || page;
    page += 1;
  } while (page <= totalPages);

  return recipes;
}

function normalizeTag(tag: MealieTag): MealieTag {
  return {
    id: tag.id,
    name: tag.name?.trim() || "未分类",
    slug: tag.slug?.trim() || tag.id,
  };
}

function sortRecipes(recipes: MenuRecipe[]) {
  return recipes.sort((left, right) => collator.compare(left.name, right.name));
}

function normalizeRecipeUrl(value: string | null | undefined) {
  const trimmed = value?.trim();

  if (!trimmed) {
    return null;
  }

  const matchedUrl = trimmed.match(/https?:\/\/\S+/i)?.[0] ?? trimmed;

  try {
    return new URL(matchedUrl).toString();
  } catch {
    return null;
  }
}

export async function getFavoriteRecipesMenu(): Promise<FavoriteRecipesMenu> {
  const favoriteIds = await fetchFavoriteRecipeIds();
  const recipes = await fetchAllRecipes();
  const tagBlacklist = getTagBlacklist();

  const sections = new Map<string, MenuSection>();
  const uncategorizedSectionId = "tag-untagged";

  for (const recipe of recipes) {
    if (!favoriteIds.has(recipe.id)) {
      continue;
    }

    const baseRecipe: MenuRecipe = {
      id: recipe.id,
      name: recipe.name,
      slug: recipe.slug,
      description: recipe.description?.trim() || "",
      orgURL: normalizeRecipeUrl(recipe.orgURL),
    };

    const tags = recipe.tags?.length ? recipe.tags.map(normalizeTag) : [];

    if (tags.length === 0) {
      if (!sections.has(uncategorizedSectionId)) {
        sections.set(uncategorizedSectionId, {
          id: uncategorizedSectionId,
          name: "未分类",
          slug: "untagged",
          recipes: [],
        });
      }

      sections.get(uncategorizedSectionId)?.recipes.push(baseRecipe);
      continue;
    }

    for (const tag of tags) {
      if (
        tagBlacklist.has(tag.name.trim().toLowerCase()) ||
        tagBlacklist.has(tag.slug.trim().toLowerCase())
      ) {
        continue;
      }

      const sectionId = `tag-${tag.slug || tag.id}`;

      if (!sections.has(sectionId)) {
        sections.set(sectionId, {
          id: sectionId,
          name: tag.name,
          slug: tag.slug,
          recipes: [],
        });
      }

      sections.get(sectionId)?.recipes.push(baseRecipe);
    }
  }

  const sortedSections = [...sections.values()]
    .map((section) => ({
      ...section,
      recipes: sortRecipes(
        section.recipes.filter(
          (recipe, index, current) =>
            current.findIndex((item) => item.id === recipe.id) === index,
        ),
      ),
    }))
    .sort((left, right) => collator.compare(left.name, right.name));

  return {
    sections: sortedSections,
    totalRecipes: favoriteIds.size,
    generatedAt: new Date().toISOString(),
  };
}
