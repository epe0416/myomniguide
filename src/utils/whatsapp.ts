// src/utils/whatsapp.ts
import { CONFIG_NEGOCIO } from '../data/config';

const SESSION_REF_KEY = 'active_ref_phone';
const LOCAL_MY_PHONE_KEY = 'my_whatsapp_phone';

function sanitizePhone(raw: string | null): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 8 ? digits : null;
}

export function getActiveWhatsAppNumber(): string {
  if (typeof window === 'undefined') return CONFIG_NEGOCIO.whatsappNumero;

  const urlParams = new URLSearchParams(window.location.search);
  const urlRef = sanitizePhone(urlParams.get('w') || urlParams.get('ref'));

  // 1. Si llega un referido por URL, lo guardamos en la sesión actual
  if (urlRef) {
    sessionStorage.setItem(SESSION_REF_KEY, urlRef);
    return urlRef;
  }

  // 2. Si el visitante ya traía un referido en esta sesión, lo conservamos al navegar
  const sessionRef = sanitizePhone(sessionStorage.getItem(SESSION_REF_KEY));
  if (sessionRef) {
    return sessionRef;
  }

  // 3. Si es el dispositivo del distribuidor configurado localmente
  const savedMyPhone = sanitizePhone(localStorage.getItem(LOCAL_MY_PHONE_KEY));
  if (savedMyPhone) {
    return savedMyPhone;
  }

  return CONFIG_NEGOCIO.whatsappNumero;
}

export function getDirectContactUrl(productName?: string): string {
  const phone = getActiveWhatsAppNumber();
  const message = productName 
    ? `${CONFIG_NEGOCIO.mensajeBase} el producto *${productName}*.`
    : `${CONFIG_NEGOCIO.mensajeBase} los productos de la guía.`;
  
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function getShareUrl(productName: string, productUrl: string): string {
  if (typeof window === 'undefined') return productUrl;

  const urlParams = new URLSearchParams(window.location.search);
  const currentRef = sanitizePhone(urlParams.get('w') || urlParams.get('ref')) 
    || sanitizePhone(sessionStorage.getItem(SESSION_REF_KEY));
  
  const myPhone = sanitizePhone(localStorage.getItem(LOCAL_MY_PHONE_KEY)) 
    || currentRef 
    || CONFIG_NEGOCIO.whatsappNumero;
  
  const baseCleanUrl = productUrl.split('?')[0];
  const referralUrl = `${baseCleanUrl}?w=${myPhone}`;

  const message = `¡Hola! Te comparto la ficha técnica oficial de *${productName}* en MyOmniGuide:\n\n${referralUrl}`;
  
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
}

/**
 * Hidrata en el cliente todos los botones de contacto y compartir de la página actual
 * manteniendo CONFIG_NEGOCIO como única fuente de verdad.
 */
export function hydrateWhatsappElements(): void {
  if (typeof window === 'undefined') return;

  // Hidratar enlaces de contacto directo
  document.querySelectorAll<HTMLAnchorElement>('[data-whatsapp-cta], #whatsapp-contact-btn').forEach((link) => {
    const productName = link.getAttribute('data-product-name') || undefined;
    link.href = getDirectContactUrl(productName);
  });

  // Hidratar botones/enlaces de compartir ficha con referido automático
  document.querySelectorAll<HTMLAnchorElement>('[data-whatsapp-share]').forEach((link) => {
    const productName = link.getAttribute('data-product-name') || '';
    if (productName) {
      link.href = getShareUrl(productName, window.location.href);
    }
  });
}