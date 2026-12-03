# README_nav_v04 · the C3-E4 menu and rail data

1. `c3e4-nav_v04.json` holds the top menu and every project's rail. The shell pages are generated from it by `00_src/C3-E4_vk_site-build_v04.py` (vena-kodama).
2. `menu`: the order of the top-bar entries, as keys of `projects`. `more`: the last top-bar group (site pages, then links to other sites). `more.groups` (v05): named groups of outside links, `[{heading, items: [{title, href}]}]`; each is listed under More and is one card on the home page; its links open in a new tab.
3. `projects.<key>`: `label` (top bar and rail head), `page` (the project page address), `tree` (where it sits in the Project Tree), `desc` (one plain line on the home card), `image` (home card), `categories`.
4. `categories[]`: `name` (small heading in the rail), `items[]` (newest first), optional `earlier[]` (folded under "Earlier versions").
5. Item: `title`, `href` (address from the site root, or a full URL), `version`, `status` (`live`, `earlier` or empty), `date` (yyyy-mm-dd), `frame`.
6. `frame: true`: the page opens under the top bar in one frame, at `kodamas/<folder>_<file>.html`, with an "open alone" link. `false`: the link goes straight to it.
7. A lane adds or changes only its own project's block, keeps newest first, and marks exactly the live version `live`.
8. Any page can join the look by loading `c3e4-ui_v04.css` and `c3e4-shell_v04.js` and copying the `<header class="c4-bar">` block; the menu links are plain anchors.
9. `newest`: the one entry shown under "Newest" on the home page.
10. Not here: browser storage, analytics, outside fonts or scripts. Every page keeps `noindex,nofollow`; there is no sitemap.xml.
11. From builder v05 (`00_src/C3-E4_vk_site-build_v05.py`, 3 Dec 2026): optional item key `fold` (`true`: the framed page opens with the side menu folded and no title strip, for kodama pages); every framed page loads `c3e4-view_v05.js` and its frame allows full screen. Run the builder after every change to this file.
