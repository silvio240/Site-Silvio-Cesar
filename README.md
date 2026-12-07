# Site Silvio DevWeb

## Desenvolvimento e build

```sh
npm install
npm run dev
```

Gere e confira a versão de produção com:

```sh
npm run build
npm run preview
```

O build estático fica em `dist/` e inclui `index.html`, `carrossel.html`, os ativos versionados, `robots.txt`, `sitemap.xml` e os avisos de licença. Os arquivos-fonte originais permanecem na raiz; as imagens WebP otimizadas usadas pelo site ficam em `assets/`.

## Publicação

Publique o conteúdo completo de `dist/` em qualquer hospedagem estática, preservando a estrutura de pastas e os nomes dos arquivos. Como os arquivos em `assets/` recebem hash no nome, a hospedagem/CDN pode usar `Cache-Control: public, max-age=31536000, immutable` para essa pasta. Configure Brotli ou Gzip na hospedagem/CDN para HTML, CSS e JavaScript; WebP e MP4 já são formatos comprimidos. A configuração HTTP depende do provedor e não é gerada pelo build.

### Netlify

O arquivo `netlify.toml` configura o build com `npm run build` e a publicação da pasta `dist/`. Conecte o repositório no Netlify; novos pushes na branch publicada executarão o build automaticamente.
