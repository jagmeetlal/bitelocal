# Contributing to BiteLocal

Thanks for your interest in BiteLocal — dish-first food discovery for Toronto.

## Ways to help

- **Report a bug** using the Bug report issue template.
- **Suggest a feature** using the Feature request issue template.
- **Improve the docs** — README fixes and clearer setup steps are welcome.
- **Pick a roadmap issue** and comment on it before you start, so work is not duplicated.

## Running the app locally

No build step and no dependencies. Either open `index.html` in your browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

Use the Customer / Partner / Admin switcher in the header to try all three sides.
To reset the demo data, use Profile → Reset demo data.

## Ground rules

- Keep it simple: vanilla HTML, CSS and JavaScript, no framework and no build step.
- The starter catalog is demo seed data. Do not present sample restaurants, prices or reviews as real businesses or real customer reviews.
- Never commit secrets, API keys or personal data.
- Test your change in a browser before opening a pull request, and say what you tested.

## Pull requests

1. Fork the repo and create a branch from `main`.
2. Make one focused change per pull request.
3. Describe what changed and how you tested it.
4. Link the related issue, if there is one.

## License

By contributing, you agree that your contributions are licensed under the MIT License in this repository.
