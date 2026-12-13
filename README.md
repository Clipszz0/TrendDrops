# TrendDrops
I run a TikTok and YouTube Shorts channel that posts short daily videos for a young audience (teens and young adults into streaming, gaming and internet culture). I'm adding a "Trend Drops" series that spotlights trending, viral products, mainly tech gadgets, gaming accessories, home items and gift ideas

## Editing products

All products live in `products.json`. Each item supports:

- `name`: product title shown on the card
- `cat`: one of `Tech`, `Gaming`, `Home`, `Style`
- `tier`: price band, `$` (under $25), `$$` ($25–$100), or `$$$` ($100+)
- `badge`: label on the card, e.g. `Viral on TikTok`, `Best seller`, `Gift pick`
- `why`: one-sentence description
- `q`: search term used for the Amazon link
- `kind`: illustration used when there's no photo (`bottle`, `camera`, `headset`, etc.)
- `img`: optional product image URL. When set, it replaces the illustration. Leave it out until the image source is approved.

`tag` is the Amazon Associates tracking ID, added to every link once you have one.
