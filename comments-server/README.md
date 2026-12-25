# Blog comments

A small comment server for both of Luke's blogs: Print Lab and the one on www.studiograham.net. It runs on Cloudflare's free plan and nothing in this folder is published on the site.

- Visitors give a name (a nickname is fine) and a comment. No account, no email address.
- Nothing shows on a blog until it's published from the moderation page, `/moderate` on the server's address.
- Deleting a comment removes it for good.
- No IP addresses are saved. To limit spam, the server keeps a scrambled code for each visitor, made with a random key that is replaced every day, and clears old codes daily.

## Settings in Cloudflare

- `DB`: the D1 database. The tables are created on first use.
- `MOD_PASSWORD`: a secret of at least 12 characters. Never put it in this repo. Changing it signs every device out.
- `ALLOWED_ORIGIN`: Print Lab's address.
- `PHOTO_ORIGIN`: the photography site's address.

## Settings in Print Lab

- `comments_server` in `_config.yml` is the server's address. Leave it empty to turn comments off everywhere.
- `comments: false` at the top of a post turns them off for that post.
