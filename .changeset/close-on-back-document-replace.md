---
'@windmorph/react': patch
---
Fixed: a replace that loads a new document while a modal surface with `closeOnBack` is open (a router's replace that ends as a full page load) no longer leaves the page it left under the new one, where Back stopped at an address that may be gone. Where the browser has the Navigation API, the load is made from the page's own entry. In Firefox and in browsers without the Navigation API the entry still stays: `closeOnBack`'s docs say to turn it off on a dialog whose action may leave by a full page load.
