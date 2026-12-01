export type PassageAnchor = { start: number; end: number };
export function validAnchor(anchor: unknown, quote: string): anchor is PassageAnchor {
  if (!anchor || typeof anchor !== 'object') return false;
  const {start,end}=anchor as PassageAnchor;
  return Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start>=0&&end>start&&end-start===quote.length;
}
/** Never pick the first occurrence of an ambiguous legacy quotation. */
export function resolveAnchor(text: string, quote: string, anchor?: PassageAnchor): PassageAnchor | null {
  if (!quote) return null;
  if(anchor&&validAnchor(anchor,quote)&&text.slice(anchor.start,anchor.end)===quote) return anchor;
  const start=text.indexOf(quote);
  if(start<0||text.indexOf(quote,start+1)!==-1)return null;
  return {start,end:start+quote.length};
}
