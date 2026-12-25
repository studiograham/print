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
2. For the photo on the post's home page card, add to the front matter:
   `card_image: /assets/photos/trevor-hotend.jpg`
3. For a photo inside the text, with a caption:
   `<figure class="photo"><img src="/assets/photos/bench-brackets.jpg" alt="Describe the photo"><figcaption>Caption</figcaption></figure>`

   To keep a tall photo from filling the screen, use `<figure class="photo" style="max-width: 520px">`.
4. For a YouTube video inside the text (swap in the ID from the end of its link):
   `<figure class="photo"><iframe class="yt" src="https://www.youtube-nocookie.com/embed/VIDEO_ID" title="Describe the video" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe><figcaption>Caption</figcaption></figure>`

Every post starts with a coloured banner showing its layer number, made from `chapter` and `colour`.
There are no cover photos or videos at the top of posts: put them in the text instead.
A post without a `card_image` shows the same banner on its home page card.

## Comments

Every post has a comment box. Nothing appears until Luke publishes it from the moderation page.
To turn comments off on one post, add `comments: false` to its front matter.
How it works is in `comments-server/README.md`.

## What's where

- `_posts/`: the blog posts, one Markdown file each
- `about/index.md`: The fleet page
- `index.md`: the intro text on the home page
- `_layouts/`, `_includes/`: page templates
- `assets/css/lab.css`: the look (colours are at the top)
- `comments-server/`: the comment server, which runs on Cloudflare and isn't part of the site
- `assets/js/comments.js`, `_includes/comments.html`: the comment box under each post
- `assets/fonts/`: Space Grotesk and JetBrains Mono (both SIL Open Font Licence)
- `CNAME`: tells GitHub Pages the site lives at print.studiograham.net
