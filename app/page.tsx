import { ForkKnife } from "@phosphor-icons/react/dist/ssr";

import { getFavoriteRecipesMenu, MealieConfigurationError } from "@/lib/mealie";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  try {
    const menu = await getFavoriteRecipesMenu();

    return (
      <main className="page-shell">
        <section className="hero">
          <div className="hero__icon" aria-hidden="true">
            <ForkKnife weight="fill" />
          </div>
          <h1 className="hero__title">Keao&apos;s Kitchen</h1>
        </section>

        {menu.sections.length > 0 ? (
          <section className="menu-grid" aria-label="Favorite dishes grouped by tag">
            {menu.sections.map((section) => (
              <article key={section.id} className="menu-section" id={section.id}>
                <header className="menu-section__header">
                  <h2 className="menu-section__title">{section.name}</h2>
                </header>

                <ul className="dish-list">
                  {section.recipes.map((recipe) => (
                    <li key={`${section.id}-${recipe.id}`} className="dish-list__item">
                      <div className="dish-list__heading">
                        <span className="dish-list__name">{recipe.name}</span>
                      </div>
                      {recipe.description ? (
                        <p className="dish-list__description">{recipe.description}</p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </section>
        ) : (
          <section className="empty-state">
            <p className="empty-state__title">还没有找到被标记为喜欢的菜品。</p>
            <p className="empty-state__text">
              请先在 Mealie 里将 recipe 设为 favorite，再刷新页面。
            </p>
          </section>
        )}
      </main>
    );
  } catch (error) {
    const isConfigurationError = error instanceof MealieConfigurationError;

    return (
      <main className="page-shell">
        <section className="hero hero--error">
          <div className="hero__icon" aria-hidden="true">
            <ForkKnife weight="fill" />
          </div>
          <h1 className="hero__title">Keao&apos;s Kitchen</h1>
          <p className="hero__description">
            {isConfigurationError
              ? error.message
              : "读取 Mealie 数据时发生错误，请检查服务地址、API Token 和网络连通性。"}
          </p>
          <div className="setup-card">
            <p>需要设置以下环境变量：</p>
            <code>MEALIE_BASE_URL</code>
            <code>MEALIE_API_TOKEN</code>
          </div>
        </section>
      </main>
    );
  }
}
