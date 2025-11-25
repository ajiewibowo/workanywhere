/**
 * Google AdSense slot IDs configuration
 * 
 * To get your slot IDs:
 * 1. Go to AdSense dashboard > Ads > By ad unit
 * 2. Create ad units for each placement
 * 3. Copy the ad slot ID (format: xxxxxxxxx)
 * 4. Replace the placeholder values below
 */

export const ADSENSE_SLOTS = {
  /** Banner ad at the top of guide pages */
  GUIDES_TOP: '2032768982',
  
  /** In-article ad in the middle of guide pages */
  GUIDES_IN_ARTICLE: '8406605644',
  
  /** Banner ad at the top of definition pages */
  DEFINITIONS_TOP: '9045007691',
  
  /** In-article ad in the middle of definition pages */
  DEFINITIONS_IN_ARTICLE: '5700551257',
  
  /** Footer ad displayed on all public pages (excludes admin routes) */
  FOOTER_GLOBAL: '6223403235',
} as const;

