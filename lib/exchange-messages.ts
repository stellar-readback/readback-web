/** Text for path payments and for offers on the Stellar exchange. */
export interface ExchangeMessages {
  /** `to` is null when the receiver is the sender. The operation is then only an exchange. */
  strictSend: (send: string, receiveMin: string, to: string | null) => string;
  strictReceive: (sendMax: string, receive: string, to: string | null) => string;
  sell: (amount: string, buying: string) => string; buy: (amount: string, selling: string) => string;
  updateSell: (id: string, amount: string, buying: string) => string; updateBuy: (id: string, amount: string, selling: string) => string;
  remove: (id: string, selling: string, buying: string) => string;
  /** One unit of `unit` costs `price`. */
  price: (price: string, unit: string, exact: boolean) => string;
  send: string; sendMax: string; receive: string; receiveMin: string; path: string; selling: string; buying: string; priceLabel: string; offerId: string;
  /** What an offer means after the signature. */
  open: string;
}

export const exchangeEn: ExchangeMessages = {
  strictSend: (send, min, to) => (to === null ? `Exchange ${send} for at least ${min}` : `Send ${send}. ${to} gets at least ${min}`),
  strictReceive: (max, receive, to) => (to === null ? `Exchange up to ${max} for ${receive}` : `Send ${receive} to ${to} and pay up to ${max}`),
  sell: (amount, buying) => `Offer to sell ${amount} for ${buying}`,
  buy: (amount, selling) => `Offer to buy ${amount} and pay with ${selling}`,
  updateSell: (id, amount, buying) => `Change offer ${id}: sell ${amount} for ${buying}`,
  updateBuy: (id, amount, selling) => `Change offer ${id}: buy ${amount} and pay with ${selling}`,
  remove: (id, selling, buying) => `Remove offer ${id} (${selling} for ${buying})`,
  price: (price, unit, exact) => `${exact ? "" : "about "}${price} for 1 ${unit}`,
  send: "You pay", sendMax: "You pay at most", receive: "Recipient gets", receiveMin: "Recipient gets at least",
  path: "Exchanged through", selling: "Sell", buying: "Buy", priceLabel: "Price", offerId: "Offer ID",
  open: "Another person can accept this offer now or later. A part that nobody accepts stays open until you remove it.",
};

export const exchangeEs: ExchangeMessages = {
  strictSend: (send, min, to) => (to === null ? `Cambiar ${send} por al menos ${min}` : `Enviar ${send}. ${to} recibe al menos ${min}`),
  strictReceive: (max, receive, to) => (to === null ? `Cambiar hasta ${max} por ${receive}` : `Enviar ${receive} a ${to} y pagar hasta ${max}`),
  sell: (amount, buying) => `Oferta para vender ${amount} por ${buying}`,
  buy: (amount, selling) => `Oferta para comprar ${amount} y pagar con ${selling}`,
  updateSell: (id, amount, buying) => `Cambiar la oferta ${id}: vender ${amount} por ${buying}`,
  updateBuy: (id, amount, selling) => `Cambiar la oferta ${id}: comprar ${amount} y pagar con ${selling}`,
  remove: (id, selling, buying) => `Quitar la oferta ${id} (${selling} por ${buying})`,
  price: (price, unit, exact) => `${exact ? "" : "aproximadamente "}${price} por 1 ${unit}`,
  send: "Pagas", sendMax: "Pagas como máximo", receive: "El destinatario recibe", receiveMin: "El destinatario recibe al menos",
  path: "Cambiado a través de", selling: "Vender", buying: "Comprar", priceLabel: "Precio", offerId: "ID de la oferta",
  open: "Otra persona puede aceptar esta oferta ahora o más tarde. La parte que nadie acepta queda abierta hasta que la quites.",
};

export const exchangeFr: ExchangeMessages = {
  strictSend: (send, min, to) => (to === null ? `Échanger ${send} contre au moins ${min}` : `Envoyer ${send}. ${to} reçoit au moins ${min}`),
  strictReceive: (max, receive, to) => (to === null ? `Échanger jusqu’à ${max} contre ${receive}` : `Envoyer ${receive} à ${to} et payer jusqu’à ${max}`),
  sell: (amount, buying) => `Offre de vente de ${amount} contre ${buying}`,
  buy: (amount, selling) => `Offre d’achat de ${amount}, payé avec ${selling}`,
  updateSell: (id, amount, buying) => `Modifier l’offre ${id} : vendre ${amount} contre ${buying}`,
  updateBuy: (id, amount, selling) => `Modifier l’offre ${id} : acheter ${amount}, payé avec ${selling}`,
  remove: (id, selling, buying) => `Retirer l’offre ${id} (${selling} contre ${buying})`,
  price: (price, unit, exact) => `${exact ? "" : "environ "}${price} pour 1 ${unit}`,
  send: "Vous payez", sendMax: "Vous payez au maximum", receive: "Le destinataire reçoit", receiveMin: "Le destinataire reçoit au moins",
  path: "Échangé en passant par", selling: "Vendre", buying: "Acheter", priceLabel: "Prix", offerId: "ID de l’offre",
  open: "Une autre personne peut accepter cette offre maintenant ou plus tard. La partie que personne n’accepte reste ouverte jusqu’à ce que vous la retiriez.",
};
