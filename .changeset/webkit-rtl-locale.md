---
'@windmorph/react': patch
---

Fixed: in Safari and other WebKit browsers, the arrow keys of Tabs, menus, lists, toolbars, sliders, radio and button groups and the date and time fields in a right-to-left region of a left-to-right page (and `DomDirectionLocale`'s) went the wrong way. WebKit reads a locale's direction from its language, so `localeWithDirection`'s `en-Arab-US` was left to right there; where the engine reads the tag the other way, the tag now drops the language (`en-US` → `und-Arab-US`), which every engine reads right to left. Other browsers keep the tag they had. In WebKit, React Aria's own words in such a region are English and its own formats the browser's default locale's; the components' own dates, times and numbers still follow the page's locale.
