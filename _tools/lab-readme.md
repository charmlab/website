# CHARM Lab website

This Jekyll repository builds the website at research.amirhkarimi.com. It has its own history and publishing workflow. Changes here require no access to the personal website.

## Contribute

1. Create a branch in the lab repository. For a photo, put a square JPG, PNG, or WebP in `assets/profile-pics/` and update your entry in `_data/group.yaml`. Use `image: "/assets/profile-pics/your-name.jpg"`. Omit the field to show initials. Only upload a photo you have permission to publish.
2. For a paper, add a record to `_data/publications.yaml` with a unique, permanent lowercase `slug` (words separated by hyphens), title, authors, venue, paper_pdf, pillars, a one-sentence `tldr` and a technical `abstract`. Jekyll generates a page for each slug. Use Inspect or Correct for a clear fit. Leave pillars empty ([]) for other or exploratory work. Add Selected for featured work. Supply metric_source with any acceptance_rate or impact_factor. Include impact_year for journal metrics. Leave unknown values out.
3. Add a Markdown file in `_posts/YYYY-MM-DD-your-slug.md` using the existing article as a model. Use a publication date up to today. Set `post: your-slug` in the matching paper. The paper links to the published post. The sample post is unpublished. Omit `published: false` when your post is ready. Each article opens with the paper’s TL;DR and links back to Publications. Build on it with an example in the post body.

```yaml
---
layout: lab
nav: research
title: "Your headline"
description: "One sentence about the question you studied."
---
```

Explain the problem, what you tested, and what you found. Include a link to the paper. Use original or licensed images.

Run `bundle install` and `bundle exec jekyll serve` to preview. Push your branch and open a pull request. Merges to main deploy via GitHub Actions when Pages is enabled. Local previews queue events without transmitting them to Google.

## Initial launch

Create the lab repository in the charmlab organization and enable GitHub Pages with GitHub Actions as the source. Grant contributors access only to the lab repository. Configure branch review for main if desired.

Verify the domain and set the Pages custom domain to research.amirhkarimi.com before pointing the research CNAME to charmlab.github.io. Leave the apex personal domain unchanged. Wait for DNS and certificate issuance and enforce HTTPS. Check the homepage, a paper, a blog link, a photo, and GA4 Realtime.
[GitHub Pages custom domains](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)

After the new site works, change charmlab.ca from masking to permanent 301 forwarding to https://research.amirhkarimi.com/ using Forward only. Check www separately.
[GoDaddy forwarding](https://www.godaddy.com/help/forward-my-godaddy-domain-12123)

At cutover, point personal-site lab links at the new host, including the coin and audience map. Retain redirects for /research/ and /research/blog/* that preserve anchors and queries. Maintain the lab data in this repository from then on. The personal homepage's three paper highlights are a separate snapshot.
