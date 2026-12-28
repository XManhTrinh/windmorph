---
'@windmorph/react': patch
---

Fixed: a server-rendered `DatePicker` or `DateRangePicker` opened on a later day than its HTML was made, or in another time zone around midnight, marks the person's own today, and with no date opens on its month. It kept the server's day as "Today", with its Tab stop there, and React reported a hydration error in another month. The server's HTML no longer marks a today.
