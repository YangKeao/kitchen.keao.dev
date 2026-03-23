# Keao's Kitchen

A TypeScript website built with Next.js that reads favorite recipes from Mealie and renders them as a menu grouped by Mealie tags.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your environment file:

   ```bash
   cp .env.example .env.local
   ```

3. Fill in the required values:

   - `MEALIE_BASE_URL`: your Mealie server URL, for example `https://mealie.example.com`
   - `MEALIE_API_TOKEN`: a user API token created from Mealie profile settings
   - `MEALIE_TAG_BLACKLIST`: optional comma-separated tag names or slugs to hide, for example `异国风味,yi-guo-feng-wei`

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open `http://localhost:3000`.

## Docker

Build the production image locally:

```bash
docker build -t kitchen-keao-dev .
```

Run it with the required Mealie configuration:

```bash
docker run --rm -p 3000:3000 \
  -e MEALIE_BASE_URL=https://mealie.example.com \
  -e MEALIE_API_TOKEN=your_mealie_api_token \
  -e MEALIE_TAG_BLACKLIST=异国风味 \
  kitchen-keao-dev
```

The image is built from a multi-stage Dockerfile and runs the Next.js standalone server as a non-root user.

## GitHub Actions

`.github/workflows/docker-image.yml` will:

- build the Docker image for every pull request
- build and push multi-arch images (`linux/amd64` and `linux/arm64`) to `ghcr.io/<owner>/<repo>` on pushes to `main` or `master`
- publish version tags when pushing tags such as `v1.2.3`

## API

- `GET /api/menu`: returns the aggregated favorite recipes grouped by tag.

## Notes

- The homepage fetches data on the server and always requests fresh content from Mealie.
- Recipes without tags are grouped into `未分类`.
- A recipe that has multiple tags will appear in each relevant section.
- Tags listed in `MEALIE_TAG_BLACKLIST` are excluded from the rendered menu.
