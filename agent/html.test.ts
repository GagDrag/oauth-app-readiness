import { describe, expect, it } from 'vitest';
import { htmlToText } from './html';

describe('htmlToText', () => {
  it('strips tags, scripts and styles', () => {
    const html = '<html><head><style>p { color: red }</style><script>var x = "<p>no</p>";</script></head><body><h1>Title</h1><p>Some <b>bold</b> text.</p><noscript>Turn on JS</noscript></body></html>';
    expect(htmlToText(html)).toBe('Title Some bold text.');
  });

  it('decodes entities', () => {
    expect(htmlToText('<p>A &amp; B &lt;c&gt; &quot;d&quot; &#39;e&#39; &#x2014; f&nbsp;g &rsquo;</p>')).toBe('A & B <c> "d" ' + "'e'" + ' — f g ’');
  });

  it('collapses whitespace', () => {
    expect(htmlToText('<div>' + String.fromCharCode(10) + '  one' + String.fromCharCode(10, 10, 9) + ' two   </div><div>three</div>')).toBe('one two three');
  });
});
