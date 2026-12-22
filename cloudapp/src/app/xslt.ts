declare function require(moduleName: string): string;

let polyfillLoading: Promise<void>;

function loadProcessor(): Promise<void> {
  if (typeof XSLTProcessor !== 'undefined') {
    return Promise.resolve();
  }

  if (!polyfillLoading) {
    const polyfillWindow = window as Window & { xsltDontAutoloadXmlDocs?: boolean };
    polyfillWindow.xsltDontAutoloadXmlDocs = true;
    polyfillLoading = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = require('file-loader?esModule=false&name=assets/xslt-polyfill.[hash].[ext]!xslt-polyfill');
      script.onload = () => {
        if (typeof XSLTProcessor === 'undefined') {
          script.remove();
          reject(new Error('The XSLT polyfill did not initialize.'));
        } else {
          resolve();
        }
      };
      script.onerror = () => {
        script.remove();
        reject(new Error('Could not load the XSLT polyfill.'));
      };
      document.head.appendChild(script);
    }).catch(err => {
      polyfillLoading = null;
      throw err;
    });
  }
  return polyfillLoading;
}

export async function transformXslt(xml: string, xsl: string): Promise<string> {
  await loadProcessor();
  const xmlDoc = new DOMParser().parseFromString(xml, 'text/xml');
  const xslDoc = new DOMParser().parseFromString(xsl, 'text/xml');
  const processor = new XSLTProcessor();
  processor.importStylesheet(xslDoc);
  return new XMLSerializer().serializeToString(processor.transformToFragment(xmlDoc, document));
}
