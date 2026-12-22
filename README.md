# print-bib-record
 Cloud App for printing Bib records from Alma

https://developers.exlibrisgroup.com/appcenter/print-bib-records/

Please use GitHub issues to report defects, ask questions, or suggest enhancements.
https://github.com/exlibrisgroup/print-bib-record/issues

## Update following Edge 159

Microsoft announced that Edge 159 disables browser-native XSLT processing by default.

The app uses the browser's XSLT processor when available and falls back to
the libxslt-based `xslt-polyfill` when it is not. The fallback requires
WebAssembly to be permitted by the hosting page's Content Security Policy;
custom stylesheets using external imports or documents may not work in its
synchronous XSLTProcessor API.

## Testing

After installing dependencies, run `npm run test:xslt` from the project root.
The test checks native processor selection, shared polyfill loading for
concurrent transformations, and retrying after a loading failure. It uses
mock processors and does not test actual XSL transformations.

