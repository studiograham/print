# Studio Graham Print Lab

Luke Graham's 3D printing blog, at https://print.studiograham.net.
It's a Jekyll site, so GitHub Pages builds it automatically every time something changes. Nothing to install.

## Adding a new post

1. In GitHub, open the `_posts` folder and choose **Add file → Create new file**.
2. Name it `YYYY-MM-DD-short-name.md`, for example `2027-01-10-trevors-new-hotend.md`.
   The short name becomes the web address: print.studiograham.net/trevors-new-hotend/
3. Copy everything from `post-template.md`, fill it in and commit.
4. The site updates in a minute or two.

Give each post the next **chapter** number. The home page lists posts newest chapter first,
and each post gets a "Layer 07"-style label from its chapter.

Don't date a post later than today, or Jekyll will hold it back until that date arrives.

## Adding photos

1. Upload photos to `assets/photos/` (**Add file → Upload files**). Around 2000 px on the long edge is plenty.
2. For the big photo at the top of a post and on its card, add to the post's front matter:
   ```
   image: /assets/photos/trevor-hotend.jpg
   image_alt: Trevor's hotend wrapped in PLA
   image_caption: Optional caption
   image_width: 720px   (optional, keeps a tall photo from filling the screen)
   ```
3. For a photo inside the text:
   `![Describe the photo](/assets/photos/bench-brackets.jpg)`

Posts without a photo show a coloured "build plate" with the layer number instead.

## What's where

- `_posts/`: the blog posts, one Markdown file each
- `about/index.md`: The fleet page
- `index.md`: the intro text on the home page
- `_layouts/`, `_includes/`: page templates
- `assets/css/lab.css`: the look (colours are at the top)
- `assets/fonts/`: Space Grotesk and JetBrains Mono (both SIL Open Font Licence)
- `CNAME`: tells GitHub Pages the site lives at print.studiograham.net
