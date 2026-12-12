/**
 * National flags for the globe's countries, from the `flag-icons` set (MIT licence): one SVG per ISO 3166-1
 * alpha-2 code. Only the flags of countries in the map are included, and each is a separate file that the
 * browser fetches the first time that country is named, so the flags add almost nothing to the page.
 *
 * Western Sahara (EH) is deliberately left out: the territory has no flag of its own that is agreed on, and
 * the set's EH flag is that of one party to the dispute. Natural Earth's N. Cyprus and Somaliland have no
 * ISO code, so they are named without a flag.
 */
const FLAGS = import.meta.glob(
  '/node_modules/flag-icons/flags/4x3/{ae,af,al,am,ao,aq,ar,at,au,az,ba,bd,be,bf,bg,bi,bj,bn,bo,br,bs,bt,bw,by,bz,ca,cd,cf,cg,ch,ci,cl,cm,cn,co,cr,cu,cy,cz,de,dj,dk,do,dz,ec,ee,eg,er,es,et,fi,fj,fk,fr,ga,gb,ge,gh,gl,gm,gn,gq,gr,gt,gw,gy,hn,hr,ht,hu,id,ie,il,in,iq,ir,is,it,jm,jo,jp,ke,kg,kh,kp,kr,kw,kz,la,lb,lk,lr,ls,lt,lu,lv,ly,ma,md,me,mg,mk,ml,mm,mn,mr,mw,mx,my,mz,na,nc,ne,ng,ni,nl,no,np,nz,om,pa,pe,pg,ph,pk,pl,pr,ps,pt,py,qa,ro,rs,ru,rw,sa,sb,sd,se,si,sk,sl,sn,so,sr,ss,sv,sy,sz,td,tf,tg,th,tj,tl,tm,tn,tr,tt,tw,tz,ua,ug,us,uy,uz,ve,vn,vu,xk,ye,za,zm,zw}.svg',
  { eager: true, query: '?url&no-inline', import: 'default' },
) as Record<string, string>;

const BY_CODE = new Map(Object.entries(FLAGS).map(([path, url]) => [path.slice(-6, -4).toUpperCase(), url]));

/** The flag image URL for an ISO 3166-1 alpha-2 code, or null when the globe shows no flag for it. */
export function flagUrl(code: string | null | undefined): string | null {
  return (code && BY_CODE.get(code.toUpperCase())) || null;
}

/** How many flags are available (for tests). */
export const FLAG_COUNT = BY_CODE.size;
