## Identité et domaine public

Les valeurs par défaut de `src/config/brand.ts` sont MiningCalc et https://btc-mining-calc.vercel.app.
La branche `refonte-v2` sert aux prévisualisations. Seule la branche `main` doit alimenter la production.

Pour changer de nom, réglez `NEXT_PUBLIC_BRAND_NAME` dans les variables du projet Vercel.
Pour changer de domaine, ajoutez et vérifiez le domaine dans Vercel, puis réglez `NEXT_PUBLIC_SITE_URL`
sur son origine HTTPS sans chemin. Conservez l’adresse de production pour les URL canoniques des prévisualisations.
Testez en Preview et redéployez après tout changement de variable. Après validation, appliquez les valeurs
en Production, vérifiez les redirections de l’ancien domaine et soumettez le nouveau sitemap à Search Console.
Ces variables sont publiques. Le webhook Discord doit rester dans `WAITLIST_WEBHOOK_URL` côté serveur.

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
