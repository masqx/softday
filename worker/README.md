# SoftDay AI backend

The static site is hosted on GitHub Pages. The AI key must stay on a server, never in browser JavaScript.

## Deploy the Worker (Cloudflare Workers free plan)

1. Sign in at https://dash.cloudflare.com/ and open Workers & Pages.
2. Choose Create application → Worker → Deploy. Name it softday-api.
3. Open the new Worker, choose Edit code, replace the starter code with the contents of worker.js from this folder, and deploy.
4. Open Settings → Variables and Secrets and add these as encrypted secrets:
   - YANDEX_API_KEY: the API key created in Yandex AI Studio.
   - YANDEX_FOLDER_ID: the ID of the default folder in AI Studio (click the folder name at the top to copy its ID; do not use the display name).
5. Add a plain-text variable YANDEX_MODEL with value yandexgpt-5.1.
6. Save and deploy again. The Worker URL will look like https://softday-api.<your-account-subdomain>.workers.dev.

Do not paste the API key into GitHub, the website, or a chat message. Do not add a bank card for this setup. Yandex AI usage can consume promotional credits and may become paid after they run out; check the balance and usage limits in AI Studio before sending many requests.

## Connect the website

After deployment, replace the placeholder URL in the fetch call in the root script.js with your exact Worker URL, then commit the change. GitHub Pages will publish it automatically.

The Worker only accepts browser requests from https://masqx.github.io. It calls Yandex Responses API and returns structured calendar actions; the website applies those actions to its local calendar data.
