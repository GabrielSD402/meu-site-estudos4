# 🎓 Organizador Acadêmico

Plataforma pessoal para organizar disciplinas, atividades, prazos, anotações, links, arquivos e post-its. Feita só com HTML, CSS e JavaScript, sem servidor e sem serviços pagos.

## Recursos
- Painel com saudação, relógio, contadores, progresso, calendário do mês e prazos mais urgentes
- Disciplinas com cor e descrição; atividades em A fazer / Fazendo / Concluídas
- Cores e símbolos de urgência por prazo, com pop-ups de aviso ao abrir o site
- Várias anotações por atividade, com data de criação e de alteração
- Anotações e comentários por disciplina, links (abrir e copiar) e arquivos
- Post-its coloridos e fixáveis
- Modo claro e escuro
- Backup: exportar e importar os dados (JSON)

## Como usar
**Localmente:** baixe o repositório e abra `index.html` no Google Chrome.
**No VS Code:** abra a pasta e, se quiser, use a extensão Live Server.

## Estrutura
```
index.html      páginas
css/style.css   visual
js/db.js        banco de dados (IndexedDB)
js/app.js       telas e lógica
```

## Publicar no GitHub Pages
1. Crie um repositório no GitHub e envie estes arquivos (`index.html` na raiz).
2. Em **Settings > Pages**, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`.
3. O site ficará em `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

## Dados
Os dados ficam salvos no navegador (IndexedDB). Cada endereço (arquivo local, Live Server, GitHub Pages) guarda seus dados separadamente; use a aba **Backup** para levar os dados de um para outro.
