import type { ExampleId } from "./examples.ts";
import { exchangeEn, exchangeEs, exchangeFr, type ExchangeMessages } from "./exchange-messages.ts";
import type { Problem } from "./reader.ts";

export type Locale = "en" | "es" | "fr";
export const LOCALES: Record<Locale, string> = { en: "English", es: "Español", fr: "Français" };

export interface Messages {
  /** Shown while no person has checked the translation. */
  unreviewed: string;
  skip: string;
  nav: { label: string; check: string; editor: string; learn: string };
  language: string;
  network: string;
  networks: { mainnet: string; testnet: string };
  footer: string;
  noscript: string;
  notFound: { title: string; text: string; link: string };
  check: {
    title: string; lead: string; field: string; hint: string; how: string; button: string; working: string; cancel: string; clear: string; hashYes: string; hashNo: string;
    examples: string; example: Record<ExampleId, string>; exampleNote: string; privacy: string;
  };
  problems: Record<Problem, string>;
  result: {
    title: string; explained: string; notExplained: string; step: (n: number, all: number) => string;
    network: (name: string) => string; networkChoice: string;
    failed: (ledger: number) => string; done: (ledger: number) => string;
    from: string; feeFrom: string; details: string; contract: string; asset: string; function: string;
    unknownTitle: string; allKnown: string; notesAhead: (n: number) => string;
    omitted: (n: number) => string; unshown: (n: number) => string; unshownMembers: (n: number) => string;
    unverified: (names: string) => string; unscaled: string; tokenFailed: string;
    facts: Record<"zero" | "no_practical_limit" | "in_the_past", string>;
    ledgerFact: { past: string; approx: (seconds: number) => string };
    differentPayer: (payer: string) => string;
    otherIssuer: (code: string, domain: string) => string; issuer: (domain: string) => string; issuedBy: string;
    unexplained: string; noApprovalProof: string; checkNetwork: string; danger: string; operation: Record<string, string>; otherOperation: string; upload: string;
    labels: (name: string) => string; labelsSameCode: string; otherContract: string; draft: string; source: string;
    permissions: string; permissionsLead: string; noPermissions: string; by: string; unnamed: string; below: string; delegates: string;
    creation: string; expires: (ledger: number) => string; oldType: string;
    raw: string; rawLead: string; noArguments: string; caution: string;
    copy: string; copied: string; copyFailed: string;
    conditions: {
      title: string; fee: string; innerFee: string; feePayer: string;
      memo: string; noMemo: string; memoText: string; memoId: string; memoHash: string; memoReturn: string;
      time: string; noTimeLimit: string;
      notBefore: (time: string) => string; notAfter: (time: string) => string; timeRange: (from: string, to: string) => string;
      ledgers: string; ledgerFirst: (n: number) => string; ledgerBefore: (n: number) => string; ledgerRange: (first: number, before: number) => string;
      sequence: string; minSequence: (n: string) => string; minAge: (seconds: string) => string; minLedgerGap: (n: number) => string;
      extraSigners: string;
      signerKind: Record<"ed25519" | "pre_auth_tx" | "hash_x" | "signed_payload", string>;
    };
    classic: {
      exchange: ExchangeMessages;
      payment: (amount: string, to: string) => string;
      createAccount: (amount: string, account: string) => string;
      trustAdd: (asset: string, limit: string) => string;
      trustAddMax: (asset: string) => string;
      trustRemove: (asset: string) => string;
      trustPoolAdd: (pair: string, limit: string) => string;
      trustPoolAddMax: (pair: string) => string;
      trustPoolRemove: (pair: string) => string;
      setOptions: (account: string) => string;
      setOptionsOne: (setting: string, account: string) => string;
      setOptionsMany: (count: number, account: string) => string;
      masterWeightZeroFact: string;
      authImmutableFact: string;
      accountMerge: (from: string, to: string) => string;
      from: string; to: string; amount: string; funder: string; newAccount: string; startingBalance: string;
      account: string; limit: string; limitRemove: string; limitMax: string;
      poolId: string; poolAssets: string; poolFee: string;
      closingAccount: string; destination: string; noChanges: string;
      inflationDest: string; setFlags: string; clearFlags: string;
      masterWeight: string; lowThreshold: string; medThreshold: string; highThreshold: string;
      homeDomain: string; homeDomainClear: string;
      signerAdd: string; signerRemove: string; weight: (n: number) => string;
      flags: Record<"auth_required" | "auth_revocable" | "auth_immutable" | "auth_clawback_enabled", string>;
    };
  };
  editor: {
    title: string; lead: string; choose: string; own: string; load: string; loading: string; bad: string; missing: string;
    noInterface: string; fn: string; intent: string; intentHint: string; auth: string; authNone: string; authHint: string;
    fields: string; path: string; pathHint: string; label: string; format: string; plain: string;
    formats: Record<"amount" | "timestamp" | "duration" | "percent" | "bool" | "enum", string>;
    token: string; self: string; decimals: string; yes: string; no: string; values: string; valuesHint: string;
    add: string; remove: (label: string) => string; up: (label: string) => string; removeFunction: string; start: string;
    errors: string; valid: string; preview: string; previewNote: string; json: string; download: string; next: string;
  };
  learn: { title: string; guide: { title: string; steps: string[]; otherWallet: string }; sections: { title: string; text: string[] }[]; cta: string };
}

interface DurationUnits {
  d: [string, string];
  h: [string, string];
  m: [string, string];
  s: [string, string];
}

function approxUnit(seconds: number, units: DurationUnits): string {
  const pick = (n: number, [one, many]: [string, string]): string => `${n} ${n === 1 ? one : many}`;
  if (seconds >= 86_400) return pick(Math.round(seconds / 86_400), units.d);
  if (seconds >= 3_600) return pick(Math.round(seconds / 3_600), units.h);
  if (seconds >= 60) return pick(Math.round(seconds / 60), units.m);
  return pick(seconds, units.s);
}

const EN_UNITS: DurationUnits = { d: ["day", "days"], h: ["hour", "hours"], m: ["minute", "minutes"], s: ["second", "seconds"] };
const ES_UNITS: DurationUnits = { d: ["día", "días"], h: ["hora", "horas"], m: ["minuto", "minutos"], s: ["segundo", "segundos"] };
const FR_UNITS: DurationUnits = { d: ["jour", "jours"], h: ["heure", "heures"], m: ["minute", "minutes"], s: ["seconde", "secondes"] };

const en: Messages = {
  unreviewed: "",
  skip: "Skip to the content",
  nav: { label: "Pages", check: "Check", editor: "Label editor", learn: "Learn" },
  language: "Language",
  network: "Network",
  networks: { mainnet: "Mainnet (real money)", testnet: "Testnet (practice)" },
  footer: "Labels are statements by their authors. They do not show that a contract is honest. Readback never signs and never asks for a secret key.",
  noscript: "JavaScript is turned off. Readback reads transactions in your browser, so it needs JavaScript. Your transaction does not leave this page.",
  notFound: {
    title: "Page not found",
    text: "This address does not match a page on Readback.",
    link: "Go to the check page",
  },
  check: {
    title: "Paste a transaction. Read what it does.",
    lead: "Your wallet asks you to sign something. Copy it here first, and Readback says it back in plain words.",
    field: "Transaction or transaction hash",
    hint: "Never paste a secret key or recovery words. Nobody needs them to read a transaction.",
    how: "How do I copy it from my wallet?",
    button: "Read it back", working: "Reading…", cancel: "Cancel", clear: "Clear",
    hashYes: "Yes, look up this transaction", hashNo: "No, or I do not know: clear it",
    examples: "Or look at an example:",
    example: { transfer: "Send money", swap: "Swap tokens", unknown: "A call with no explanation" },
    exampleNote: "This is an example, not your transaction. The contracts are real and the accounts are made up.",
    privacy: "Your browser does the reading. The pasted transaction does not leave this page. The network server gets only contract IDs, or the hash if you agree to send it.",
  },
  problems: {
    empty: "Paste a transaction first.",
    secret: "That looked like a secret key or recovery words, so the field is now empty. Nothing was sent. If you pasted it on another site too, move your funds to a new account.",
    hash: "Is this a transaction hash? A private key can look the same. A hash is public, but a private key is secret and must never be sent. Nothing was sent yet. If you agree, the hash goes to the network server.",
    too_long: "This text is too long to be a Stellar transaction. Nothing was sent. Check that you copied only one transaction.",
    unknown: "This is not a transaction that Readback knows. In your wallet, look for “Copy XDR” or “Transaction details”, and copy the full text.",
    not_found: "The network server does not have this hash. It keeps only some days of history. Also check that the network at the top is correct.",
    network: "The network server did not answer, so the call cannot be explained. This says nothing about the transaction itself. Try again in a minute.",
    wrong_network: "This text is for the other network. Change the network at the top and try again.",
    unreadable: "This text starts like a transaction, but it cannot be read. Copy it again, from the first to the last character.",
  },
  result: {
    title: "What this transaction does", explained: "Explained", notExplained: "Not explained",
    step: (n, all) => `Step ${n} of ${all}`,
    network: (name) => `Network: ${name}`,
    networkChoice: "You selected this network. The transaction does not say which network it is for.",
    failed: (ledger) => `This transaction failed in ledger ${ledger}. It did not do what is shown here. Only the fee was paid.`,
    done: (ledger) => `This transaction already ran, in ledger ${ledger}. It cannot be stopped.`,
    from: "Account", feeFrom: "Fee paid by", details: "Details", contract: "Contract", asset: "Asset", function: "Function",
    notesAhead: (n) => (n === 1 ? "Caution: one note comes after the values." : `Caution: ${n} notes come after the values.`),
    unknownTitle: "What Readback does not know",
    allKnown: "Readback found a label for each value it shows. It cannot know if the other side is honest.",
    omitted: (n) => (n === 1 ? "One value has no label. It is in the full call below." : `${n} values have no label. They are in the full call below.`),
    unshown: (n) => (n === 1 ? "One list item has no label. Read it in the full call before you sign." : `${n} list items have no label. Read them in the full call before you sign.`),
    unshownMembers: (n) => (n === 1 ? "One member of a structured value has no label. Read it in the full call before you sign." : `${n} members of structured values have no label. Read them in the full call before you sign.`),
    unverified: (names) => `The token contract itself gives the name and scale in “${names}”. Any contract can use any name.`,
    unscaled: "The scale of a token is not known, so an amount is shown as a raw number.",
    facts: {
      zero: "This number is 0.",
      no_practical_limit: "This is the largest possible number, so there is no practical limit.",
      in_the_past: "This time is in the past, by the clock of your computer.",
    },
    ledgerFact: {
      past: "This ledger is in the past.",
      approx: (seconds) => `About ${approxUnit(seconds, EN_UNITS)} from now.`,
    },
    tokenFailed: "The scale of a token could not be read from the network, so an amount is shown as a raw number.",
    differentPayer: (payer) => `This call uses approval from ${payer}, not the account that starts this step.`,
    otherIssuer: (code, domain) => `This ${code} does not come from ${domain}. Another account made a token with the same name.`,
    issuer: (domain) => `issued by ${domain}`, issuedBy: "issued by",
    unexplained: "Readback cannot tell you what this step does. If you do not know why your wallet asks for it, do not sign.",
    noApprovalProof: "No proof shows whose approval this call needs, so Readback does not explain the permission. If you do not expect this exact call, do not sign.",
    checkNetwork: "Check that the network at the top of the page is the network of this transaction.",
    danger: "This kind of step can give away control of an account, or all its money. Do not sign it if you do not know exactly why.",
    operation: {
      payment: "A payment", createAccount: "Create an account", changeTrust: "Allow or remove an asset", setOptions: "Change the settings of an account",
      accountMerge: "Close an account and send all its XLM away", pathPaymentStrictSend: "A payment that also exchanges", pathPaymentStrictReceive: "A payment that also exchanges",
      manageSellOffer: "An offer to sell", manageBuyOffer: "An offer to buy", restoreFootprint: "Restore old contract data", extendFootprintTtl: "Keep contract data for longer",
    },
    otherOperation: "An operation of the type", upload: "Upload or create a contract",
    labels: (name) => `Labels: ${name}.`,
    labelsSameCode: "Labels: from another contract with the same code.",
    otherContract: "This explanation was written for another contract with the same code. The contract in this call can have a different owner and different settings.",
    draft: "Draft. No person has reviewed them.", source: "Source code",
    permissions: "What you give permission for", permissionsLead: "A signature approves this list. A contract can use a permission only for the calls shown here.",
    noPermissions: "This step asks for no contract permission.",
    by: "Permission from", unnamed: "an account that this text does not name", below: "This also permits:", delegates: "Delegated to",
    creation: "Create a new contract. Readback does not explain this.",
    expires: (ledger) => `This permission ends at ledger ${ledger}.`,
    oldType: "This is an old type of permission. The signature does not include the account address.",
    raw: "Full call", rawLead: "These are the exact values. Nothing is left out.", noArguments: "This call has no values.", caution: "Caution",
    copy: "Copy as plain text", copied: "Explanation copied as plain text.", copyFailed: "The browser did not permit the copy. Select the text on the page and copy it.",
    conditions: {
      title: "Transaction conditions",
      fee: "Maximum fee",
      innerFee: "Inner fee",
      feePayer: "Fee paid by",
      memo: "Memo",
      noMemo: "No memo",
      memoText: "Memo (text)",
      memoId: "Memo (ID)",
      memoHash: "Memo (hash)",
      memoReturn: "Memo (return hash)",
      time: "Time limit",
      noTimeLimit: "No time limit",
      notBefore: (time) => `Not before ${time}`,
      notAfter: (time) => `Not after ${time}`,
      timeRange: (from, to) => `${from} to ${to}`,
      ledgers: "Ledger limit",
      ledgerFirst: (n) => `From ledger ${n}`,
      ledgerBefore: (n) => `Before ledger ${n}`,
      ledgerRange: (first, before) => `Ledger ${first} to before ${before}`,
      sequence: "Sequence rules",
      minSequence: (n) => `Minimum account sequence ${n}`,
      minAge: (seconds) => `Minimum age ${seconds} s`,
      minLedgerGap: (n) => `Minimum ledger gap ${n}`,
      extraSigners: "Extra signers required",
      signerKind: {
        ed25519: "Account key",
        pre_auth_tx: "Pre-authorized transaction",
        hash_x: "Secret hash",
        signed_payload: "Signed payload",
      },
    },
    classic: {
      exchange: exchangeEn,
      payment: (amount, to) => `Send ${amount} to ${to}`,
      createAccount: (amount, account) => `Create account ${account} with ${amount}`,
      trustAdd: (asset, limit) => `Allow holding ${asset} up to ${limit}`,
      trustAddMax: (asset) => `Allow holding ${asset}`,
      trustRemove: (asset) => `Remove trustline for ${asset}`,
      trustPoolAdd: (pair, limit) => `Allow holding pool shares for ${pair} up to ${limit}`,
      trustPoolAddMax: (pair) => `Allow holding pool shares for ${pair}`,
      trustPoolRemove: (pair) => `Remove trustline for pool shares of ${pair}`,
      setOptions: (account) => `Change settings of ${account}`,
      setOptionsOne: (setting, account) => `Change one setting of ${account}: ${setting}`,
      setOptionsMany: (count, account) => `Change ${count} settings of ${account}`,
      masterWeightZeroFact: "The master key weight becomes 0. This key can no longer sign transactions for this account.",
      authImmutableFact: "The auth_immutable flag cannot be removed after it is set.",
      accountMerge: (from, to) => `Close ${from} and send all XLM to ${to}`,
      from: "From",
      to: "To",
      amount: "Amount",
      funder: "Funded by",
      newAccount: "New account",
      startingBalance: "Starting balance",
      account: "Account",
      limit: "Limit",
      limitRemove: "0 (remove)",
      limitMax: "Maximum",
      poolId: "Pool ID",
      poolAssets: "Pool assets",
      poolFee: "Pool fee",
      closingAccount: "Closing account",
      destination: "Receiving account",
      noChanges: "No settings changed",
      inflationDest: "Inflation destination",
      setFlags: "Set flags",
      clearFlags: "Clear flags",
      masterWeight: "Master key weight",
      lowThreshold: "Low threshold",
      medThreshold: "Medium threshold",
      highThreshold: "High threshold",
      homeDomain: "Home domain",
      homeDomainClear: "(cleared)",
      signerAdd: "Set signer",
      signerRemove: "Remove signer",
      weight: (n) => `weight ${n}`,
      flags: {
        auth_required: "Authorization required",
        auth_revocable: "Authorization revocable",
        auth_immutable: "Authorization immutable",
        auth_clawback_enabled: "Clawback enabled",
      },
    },
  },
  editor: {
    title: "Write labels for a contract",
    lead: "A label file tells wallets how to show a call in plain words. Choose a contract, name its values, and download the file.",
    choose: "Contract with a label file", own: "Or a contract ID", load: "Load", loading: "Loading…",
    bad: "A contract ID starts with C and has 56 characters.", missing: "This contract is not on the selected network, or it is a Stellar asset, which needs no labels.",
    noInterface: "This contract does not publish its interface, so nobody can write labels for it.",
    fn: "Function", intent: "What it does", intentHint: "A few English words, such as Send tokens.",
    auth: "Who must approve", authNone: "Not stated",
    authHint: "Set this only after you read the source code. It states that the function asks this one address to approve, and no other.",
    fields: "Values to show", path: "Value", pathHint: "The name of an input. Add steps with a dot, such as requests.0.amount.",
    label: "Label", format: "Show as", plain: "As it is",
    formats: { amount: "Token amount", timestamp: "Date and time", duration: "Length of time", percent: "Percent", bool: "Yes or no words", enum: "A word for each number" },
    token: "Token address is in", self: "This contract is the token", decimals: "Decimal places", yes: "Text for yes", no: "Text for no",
    values: "Words", valuesHint: "One on each line, such as 0=Supply.",
    add: "Add a value", remove: (label) => `Remove ${label}`, up: (label) => `Move ${label} up`, removeFunction: "Remove these labels", start: "Write labels for this function",
    errors: "Fix these first", valid: "The labels agree with the contract.",
    preview: "Live result", previewNote: "This uses made-up values, not a real call.",
    json: "Label file", download: "Download JSON", next: "To share it, add the file to readback-labels. A person must review it before its status can change from draft.",
  },
  learn: {
    title: "Before you sign",
    guide: {
      title: "How to check a transaction",
      steps: [
        "A website asks you to sign. Your wallet opens. Do not confirm yet.",
        "In the wallet Varial (the old name is Freighter), choose “Transaction details”. Go down to the line “XDR” and press it. Now the full transaction is copied.",
        "Come back to this page, choose “Check”, and paste the text. Press “Read it back”.",
        "Read the sentence. Compare the amount, the kind of money and the receiver with what you wanted to do.",
        "Read the part “What Readback does not know” too, if it is there.",
        "If it is not what you wanted, or if there is no explanation, go back to your wallet and choose “Cancel”. If you cancel, the wallet signs nothing.",
      ],
      otherWallet: "We know these steps only for Varial. In a different wallet, look for the details of the transaction and for a button that copies it. If you cannot find it, ask the help desk of the wallet. Never copy your secret key or your recovery words.",
    },
    sections: [
      { title: "What a transaction is", text: ["A transaction is an instruction to a shared record book that many computers keep. On the Stellar network it can send money, swap one kind of money for another, or tell a program to do something.", "When the network accepts it, nobody can take it back. No bank and no support desk can undo it."] },
      { title: "What signing means", text: ["Your wallet holds a secret key. Signing uses that key to say “I agree to this”. The key itself never needs to leave your wallet.", "A website can ask your wallet to sign anything. The button can say “Claim your prize” while the transaction says “Send all my money”. Read the transaction, not the button."] },
      { title: "What Readback does", text: ["Pilots repeat an instruction to the control tower before they act on it. That is called a readback, and it finds mistakes in time. This page does the same with a transaction.", "It reads the contents and compares them with a label file. A label file is a list of plain words that somebody wrote for one contract. If the two do not agree, Readback shows no explanation at all."] },
      { title: "What it cannot do", text: ["Readback cannot tell you if a person or a contract is honest. A clear sentence is not a recommendation.", "If a step is not explained, you do not know what it does. It is correct to stop there and ask somebody."] },
      { title: "Three habits that help", text: ["Never give your secret key or recovery words to a person or a website. This includes websites that say they will help you.", "Compare the amount and the receiver with what you wanted to do.", "If somebody tells you to hurry, stop."] },
    ],
    cta: "Check a transaction",
  },
};

const es: Messages = {
  unreviewed: "Ninguna persona ha revisado todavía esta traducción.",
  skip: "Ir al contenido",
  nav: { label: "Páginas", check: "Comprobar", editor: "Editor de etiquetas", learn: "Aprender" },
  language: "Idioma", network: "Red",
  networks: { mainnet: "Mainnet (dinero real)", testnet: "Testnet (práctica)" },
  footer: "Las etiquetas son declaraciones de sus autores. No demuestran que un contrato sea honesto. Readback nunca firma y nunca pide una clave secreta.",
  noscript: "JavaScript está desactivado. Readback lee las transacciones en tu navegador, así que necesita JavaScript. Tu transacción no sale de esta página.",
  notFound: {
    title: "Página no encontrada",
    text: "Esta dirección no corresponde a ninguna página de Readback.",
    link: "Ir a la página de comprobación",
  },
  check: {
    title: "Pega una transacción. Lee lo que hace.",
    lead: "Tu billetera te pide firmar algo. Cópialo aquí primero y Readback lo repite con palabras sencillas.",
    field: "Transacción o hash de una transacción",
    hint: "Nunca pegues una clave secreta ni palabras de recuperación. Nadie las necesita para leer una transacción.",
    how: "¿Cómo la copio desde mi billetera?",
    button: "Leer la transacción", working: "Leyendo…", cancel: "Cancelar", clear: "Borrar",
    hashYes: "Sí, buscar esta transacción", hashNo: "No, o no lo sé: borrar",
    examples: "O mira un ejemplo:",
    example: { transfer: "Enviar dinero", swap: "Cambiar tokens", unknown: "Una llamada sin explicación" },
    exampleNote: "Esto es un ejemplo, no tu transacción. Los contratos son reales y las cuentas son inventadas.",
    privacy: "Tu navegador hace la lectura. La transacción pegada no sale de esta página. El servidor de la red solo recibe identificadores de contratos, o el hash si aceptas enviarlo.",
  },
  problems: {
    empty: "Primero pega una transacción.",
    secret: "Eso parecía una clave secreta o palabras de recuperación, así que el campo ahora está vacío. No se envió nada. Si también lo pegaste en otro sitio, mueve tus fondos a una cuenta nueva.",
    hash: "¿Es esto el hash de una transacción? Una clave privada puede tener el mismo aspecto. Un hash es público, pero una clave privada es secreta y nunca se debe enviar. Todavía no se envió nada. Si aceptas, el hash va al servidor de la red.",
    too_long: "Este texto es demasiado largo para ser una transacción de Stellar. No se envió nada. Comprueba que copiaste solo una transacción.",
    unknown: "Esto no es una transacción que Readback conozca. En tu billetera, busca “Copiar XDR” o “Detalles de la transacción” y copia el texto completo.",
    not_found: "El servidor de la red no tiene este hash. Solo guarda algunos días de historial. Comprueba también que la red de arriba sea la correcta.",
    network: "El servidor de la red no respondió, así que la llamada no se puede explicar. Esto no dice nada sobre la transacción en sí. Inténtalo de nuevo en un minuto.",
    wrong_network: "Este texto es para la otra red. Cambia la red arriba e inténtalo de nuevo.",
    unreadable: "Este texto empieza como una transacción, pero no se puede leer. Cópialo otra vez, desde el primer carácter hasta el último.",
  },
  result: {
    title: "Lo que hace esta transacción", explained: "Con explicación", notExplained: "Sin explicación",
    step: (n, all) => `Paso ${n} de ${all}`,
    network: (name) => `Red: ${name}`,
    networkChoice: "Tú elegiste esta red. La transacción no dice para qué red es.",
    failed: (ledger) => `Esta transacción falló en el ledger ${ledger}. No hizo lo que se muestra aquí. Solo se pagó la comisión.`,
    done: (ledger) => `Esta transacción ya se ejecutó, en el ledger ${ledger}. No se puede detener.`,
    from: "Cuenta", feeFrom: "Paga la comisión", details: "Detalles", contract: "Contrato", asset: "Activo", function: "Función",
    notesAhead: (n) => (n === 1 ? "Atención: hay una nota después de los valores." : `Atención: hay ${n} notas después de los valores.`),
    unknownTitle: "Lo que Readback no sabe",
    allKnown: "Readback encontró una etiqueta para cada valor que muestra. No puede saber si la otra parte es honesta.",
    omitted: (n) => (n === 1 ? "Un valor no tiene etiqueta. Está en la llamada completa, más abajo." : `${n} valores no tienen etiqueta. Están en la llamada completa, más abajo.`),
    unshown: (n) => (n === 1 ? "Un elemento de una lista no tiene etiqueta. Léelo en la llamada completa antes de firmar." : `${n} elementos de una lista no tienen etiqueta. Léelos en la llamada completa antes de firmar.`),
    unshownMembers: (n) => (n === 1 ? "Un miembro de un valor compuesto no tiene etiqueta. Léelo en la llamada completa antes de firmar." : `${n} miembros de valores compuestos no tienen etiqueta. Léelos en la llamada completa antes de firmar.`),
    unverified: (names) => `El propio contrato del token da el nombre y la escala en “${names}”. Cualquier contrato puede usar cualquier nombre.`,
    unscaled: "No se conoce la escala de un token, así que una cantidad se muestra como número sin escala.",
    facts: {
      zero: "Este número es 0.",
      no_practical_limit: "Es el número más grande posible, así que no hay un límite práctico.",
      in_the_past: "Esta fecha ya pasó, según el reloj de tu ordenador.",
    },
    ledgerFact: {
      past: "Este ledger ya pasó.",
      approx: (seconds) => `En aprox. ${approxUnit(seconds, ES_UNITS)}.`,
    },
    tokenFailed: "No se pudo leer la escala de un token desde la red, así que una cantidad se muestra como número sin escala.",
    differentPayer: (payer) => `Esta llamada usa la aprobación de ${payer}, no la cuenta que inicia este paso.`,
    otherIssuer: (code, domain) => `Este ${code} no viene de ${domain}. Otra cuenta creó un token con el mismo nombre.`,
    issuer: (domain) => `emitido por ${domain}`, issuedBy: "emitido por",
    unexplained: "Readback no puede decirte qué hace este paso. Si no sabes por qué tu billetera lo pide, no firmes.",
    noApprovalProof: "Ninguna prueba muestra qué aprobación necesita esta llamada, así que Readback no explica el permiso. Si no esperas exactamente esta llamada, no firmes.",
    checkNetwork: "Comprueba que la red de arriba sea la red de esta transacción.",
    danger: "Este tipo de paso puede entregar el control de una cuenta o todo su dinero. No lo firmes si no sabes exactamente por qué.",
    operation: {
      payment: "Un pago", createAccount: "Crear una cuenta", changeTrust: "Permitir o quitar un activo", setOptions: "Cambiar la configuración de una cuenta",
      accountMerge: "Cerrar una cuenta y enviar todos sus XLM", pathPaymentStrictSend: "Un pago que también cambia moneda", pathPaymentStrictReceive: "Un pago que también cambia moneda",
      manageSellOffer: "Una oferta de venta", manageBuyOffer: "Una oferta de compra", restoreFootprint: "Restaurar datos antiguos de un contrato", extendFootprintTtl: "Conservar más tiempo los datos de un contrato",
    },
    otherOperation: "Una operación del tipo", upload: "Subir o crear un contrato",
    labels: (name) => `Etiquetas: ${name}.`,
    labelsSameCode: "Etiquetas: de otro contrato con el mismo código.",
    otherContract: "Esta explicación se escribió para otro contrato con el mismo código. El contrato de esta llamada puede tener otro dueño y otra configuración.",
    draft: "Borrador. Ninguna persona las ha revisado.", source: "Código fuente",
    permissions: "Lo que permites", permissionsLead: "Una firma aprueba esta lista. Un contrato solo puede usar un permiso para las llamadas que se muestran aquí.",
    noPermissions: "Este paso no pide permiso para ningún contrato.",
    by: "Permiso de", unnamed: "una cuenta que este texto no nombra", below: "Esto también permite:", delegates: "Delegado a",
    creation: "Crear un contrato nuevo. Readback no explica esto.",
    expires: (ledger) => `Este permiso termina en el ledger ${ledger}.`,
    oldType: "Es un tipo antiguo de permiso. La firma no incluye la dirección de la cuenta.",
    raw: "Llamada completa", rawLead: "Estos son los valores exactos. No falta nada.", noArguments: "Esta llamada no tiene valores.", caution: "Atención",
    copy: "Copiar como texto", copied: "Explicación copiada como texto.", copyFailed: "El navegador no permitió copiar. Selecciona el texto en la página y cópialo.",
    conditions: {
      title: "Condiciones de la transacción",
      fee: "Comisión máxima",
      innerFee: "Comisión interna",
      feePayer: "Comisión pagada por",
      memo: "Memo",
      noMemo: "Sin memo",
      memoText: "Memo (texto)",
      memoId: "Memo (ID)",
      memoHash: "Memo (hash)",
      memoReturn: "Memo (hash de devolución)",
      time: "Límite de tiempo",
      noTimeLimit: "Sin límite de tiempo",
      notBefore: (time) => `No antes de ${time}`,
      notAfter: (time) => `No después de ${time}`,
      timeRange: (from, to) => `De ${from} a ${to}`,
      ledgers: "Límite de ledgers",
      ledgerFirst: (n) => `Desde el ledger ${n}`,
      ledgerBefore: (n) => `Antes del ledger ${n}`,
      ledgerRange: (first, before) => `Del ledger ${first} a antes del ${before}`,
      sequence: "Reglas de secuencia",
      minSequence: (n) => `Secuencia mínima de la cuenta ${n}`,
      minAge: (seconds) => `Antigüedad mínima ${seconds} s`,
      minLedgerGap: (n) => `Diferencia mínima de ${n} ledgers`,
      extraSigners: "Firmantes adicionales requeridos",
      signerKind: {
        ed25519: "Clave de cuenta",
        pre_auth_tx: "Transacción preautorizada",
        hash_x: "Hash secreto",
        signed_payload: "Carga firmada",
      },
    },
    classic: {
      exchange: exchangeEs,
      payment: (amount, to) => `Enviar ${amount} a ${to}`,
      createAccount: (amount, account) => `Crear la cuenta ${account} con ${amount}`,
      trustAdd: (asset, limit) => `Permitir tener ${asset} hasta ${limit}`,
      trustAddMax: (asset) => `Permitir tener ${asset}`,
      trustRemove: (asset) => `Quitar el permiso para ${asset}`,
      trustPoolAdd: (pair, limit) => `Permitir tener participaciones del fondo ${pair} hasta ${limit}`,
      trustPoolAddMax: (pair) => `Permitir tener participaciones del fondo ${pair}`,
      trustPoolRemove: (pair) => `Quitar el permiso para participaciones del fondo ${pair}`,
      setOptions: (account) => `Cambiar la configuración de ${account}`,
      setOptionsOne: (setting, account) => `Cambiar un ajuste de ${account}: ${setting}`,
      setOptionsMany: (count, account) => `Cambiar ${count} ajustes de ${account}`,
      masterWeightZeroFact: "El peso de la clave principal pasa a 0. Esta clave ya no podrá firmar transacciones de esta cuenta.",
      authImmutableFact: "La bandera auth_immutable no se puede quitar una vez activada.",
      accountMerge: (from, to) => `Cerrar ${from} y enviar todos sus XLM a ${to}`,
      from: "Desde",
      to: "Para",
      amount: "Cantidad",
      funder: "Financiada por",
      newAccount: "Cuenta nueva",
      startingBalance: "Saldo inicial",
      account: "Cuenta",
      limit: "Límite",
      limitRemove: "0 (quitar)",
      limitMax: "Máximo",
      poolId: "ID del fondo",
      poolAssets: "Activos del fondo",
      poolFee: "Comisión del fondo",
      closingAccount: "Cuenta que se cierra",
      destination: "Cuenta receptora",
      noChanges: "No se cambia ningún ajuste",
      inflationDest: "Destino de inflación",
      setFlags: "Activar banderas",
      clearFlags: "Quitar banderas",
      masterWeight: "Peso de la clave principal",
      lowThreshold: "Umbral bajo",
      medThreshold: "Umbral medio",
      highThreshold: "Umbral alto",
      homeDomain: "Dominio principal",
      homeDomainClear: "(borrado)",
      signerAdd: "Definir firmante",
      signerRemove: "Quitar firmante",
      weight: (n) => `peso ${n}`,
      flags: {
        auth_required: "Autorización requerida",
        auth_revocable: "Autorización revocable",
        auth_immutable: "Autorización inmutable",
        auth_clawback_enabled: "Recuperación activada",
      },
    },
  },
  editor: {
    title: "Escribe etiquetas para un contrato",
    lead: "Un archivo de etiquetas dice a las billeteras cómo mostrar una llamada con palabras sencillas. Elige un contrato, nombra sus valores y descarga el archivo.",
    choose: "Contrato con archivo de etiquetas", own: "O un identificador de contrato", load: "Cargar", loading: "Cargando…",
    bad: "Un identificador de contrato empieza con C y tiene 56 caracteres.", missing: "Este contrato no está en la red elegida, o es un activo de Stellar, que no necesita etiquetas.",
    noInterface: "Este contrato no publica su interfaz, así que nadie puede escribir etiquetas para él.",
    fn: "Función", intent: "Qué hace", intentHint: "Unas palabras en inglés, por ejemplo Send tokens.",
    auth: "Quién debe aprobar", authNone: "No indicado",
    authHint: "Indícalo solo después de leer el código fuente. Declara que la función pide la aprobación de esta dirección y de ninguna otra.",
    fields: "Valores que se muestran", path: "Valor", pathHint: "El nombre de una entrada. Añade pasos con un punto, por ejemplo requests.0.amount.",
    label: "Etiqueta", format: "Mostrar como", plain: "Tal como es",
    formats: { amount: "Cantidad de un token", timestamp: "Fecha y hora", duration: "Duración", percent: "Porcentaje", bool: "Palabras para sí o no", enum: "Una palabra para cada número" },
    token: "La dirección del token está en", self: "Este contrato es el token", decimals: "Cifras decimales", yes: "Texto para sí", no: "Texto para no",
    values: "Palabras", valuesHint: "Una en cada línea, por ejemplo 0=Supply.",
    add: "Añadir un valor", remove: (label) => `Quitar ${label}`, up: (label) => `Subir ${label}`, removeFunction: "Quitar estas etiquetas", start: "Escribir etiquetas para esta función",
    errors: "Corrige esto primero", valid: "Las etiquetas corresponden al contrato.",
    preview: "Resultado en vivo", previewNote: "Usa valores inventados, no una llamada real.",
    json: "Archivo de etiquetas", download: "Descargar JSON", next: "Para compartirlo, añade el archivo a readback-labels. Una persona debe revisarlo antes de que deje de ser un borrador.",
  },
  learn: {
    title: "Antes de firmar",
    guide: {
      title: "Cómo comprobar una transacción",
      steps: [
        "Un sitio web te pide firmar. Se abre tu billetera. No confirmes todavía.",
        "En la billetera Varial (antes se llamaba Freighter), elige “Transaction details” (detalles de la transacción). Baja hasta la línea “XDR” y púlsala. Ahora la transacción completa está copiada.",
        "Vuelve a esta página, elige “Comprobar” y pega el texto. Pulsa “Leer la transacción”.",
        "Lee la frase. Compara la cantidad, el tipo de dinero y el destinatario con lo que querías hacer.",
        "Lee también la parte “Lo que Readback no sabe”, si aparece.",
        "Si no es lo que querías, o si no hay explicación, vuelve a tu billetera y elige “Cancel” (cancelar). Si cancelas, la billetera no firma nada.",
      ],
      otherWallet: "Solo conocemos estos pasos para Varial. En otra billetera, busca los detalles de la transacción y un botón para copiarla. Si no lo encuentras, pregunta al servicio de ayuda de la billetera. Nunca copies tu clave secreta ni tus palabras de recuperación.",
    },
    sections: [
      { title: "Qué es una transacción", text: ["Una transacción es una instrucción para un libro de cuentas compartido que guardan muchos ordenadores. En la red Stellar puede enviar dinero, cambiar un tipo de dinero por otro o decirle a un programa que haga algo.", "Cuando la red la acepta, nadie puede deshacerla. Ni un banco ni un servicio de ayuda pueden anularla."] },
      { title: "Qué significa firmar", text: ["Tu billetera guarda una clave secreta. Firmar usa esa clave para decir “estoy de acuerdo”. La clave nunca tiene que salir de tu billetera.", "Un sitio web puede pedir a tu billetera que firme cualquier cosa. El botón puede decir “Recibe tu premio” mientras la transacción dice “Enviar todo mi dinero”. Lee la transacción, no el botón."] },
      { title: "Qué hace Readback", text: ["Los pilotos repiten una instrucción a la torre de control antes de cumplirla. En inglés eso se llama readback, y descubre errores a tiempo. Esta página hace lo mismo con una transacción.", "Lee el contenido y lo compara con un archivo de etiquetas: una lista de palabras sencillas que alguien escribió para un contrato. Si no coinciden, Readback no muestra ninguna explicación."] },
      { title: "Lo que no puede hacer", text: ["Readback no puede decirte si una persona o un contrato es honesto. Una frase clara no es una recomendación.", "Si un paso no tiene explicación, no sabes qué hace. Es correcto parar y preguntar a alguien."] },
      { title: "Tres costumbres que ayudan", text: ["Nunca des tu clave secreta ni tus palabras de recuperación a una persona o a un sitio web. Tampoco a los sitios que dicen que te van a ayudar.", "Compara la cantidad y el destinatario con lo que querías hacer.", "Si alguien te mete prisa, para."] },
    ],
    cta: "Comprobar una transacción",
  },
};

const fr: Messages = {
  unreviewed: "Personne n’a encore relu cette traduction.",
  skip: "Aller au contenu",
  nav: { label: "Pages", check: "Vérifier", editor: "Éditeur d’étiquettes", learn: "Apprendre" },
  language: "Langue", network: "Réseau",
  networks: { mainnet: "Mainnet (argent réel)", testnet: "Testnet (essais)" },
  footer: "Les étiquettes sont des déclarations de leurs auteurs. Elles ne prouvent pas qu’un contrat est honnête. Readback ne signe jamais et ne demande jamais de clé secrète.",
  noscript: "JavaScript est désactivé. Readback lit les transactions dans votre navigateur, donc JavaScript est nécessaire. Votre transaction ne quitte pas cette page.",
  notFound: {
    title: "Page introuvable",
    text: "Cette adresse ne correspond à aucune page de Readback.",
    link: "Aller à la page de vérification",
  },
  check: {
    title: "Collez une transaction. Lisez ce qu’elle fait.",
    lead: "Votre portefeuille vous demande de signer. Copiez d’abord le texte ici, et Readback le répète avec des mots simples.",
    field: "Transaction ou hash de transaction",
    hint: "Ne collez jamais une clé secrète ou des mots de récupération. Personne n’en a besoin pour lire une transaction.",
    how: "Comment la copier depuis mon portefeuille ?",
    button: "Lire la transaction", working: "Lecture…", cancel: "Annuler", clear: "Effacer",
    hashYes: "Oui, chercher cette transaction", hashNo: "Non, ou je ne sais pas : effacer",
    examples: "Ou regardez un exemple :",
    example: { transfer: "Envoyer de l’argent", swap: "Échanger des jetons", unknown: "Un appel sans explication" },
    exampleNote: "Ceci est un exemple, pas votre transaction. Les contrats sont réels et les comptes sont inventés.",
    privacy: "Votre navigateur fait la lecture. La transaction collée ne quitte pas cette page. Le serveur du réseau reçoit seulement des identifiants de contrats, ou le hash si vous acceptez de l’envoyer.",
  },
  problems: {
    empty: "Collez d’abord une transaction.",
    secret: "Ce texte ressemblait à une clé secrète ou à des mots de récupération, donc le champ est maintenant vide. Rien n’a été envoyé. Si vous l’avez aussi collé sur un autre site, déplacez vos fonds vers un nouveau compte.",
    hash: "Est-ce le hash d’une transaction ? Une clé privée peut avoir la même apparence. Un hash est public, mais une clé privée est secrète et ne doit jamais être envoyée. Rien n’a encore été envoyé. Si vous acceptez, le hash va au serveur du réseau.",
    too_long: "Ce texte est trop long pour être une transaction Stellar. Rien n’a été envoyé. Vérifiez que vous n’avez copié qu’une seule transaction.",
    unknown: "Readback ne reconnaît pas de transaction dans ce texte. Dans votre portefeuille, cherchez « Copier XDR » ou « Détails de la transaction », et copiez tout le texte.",
    not_found: "Le serveur du réseau n’a pas ce hash. Il garde seulement quelques jours d’historique. Vérifiez aussi que le réseau choisi en haut est le bon.",
    network: "Le serveur du réseau n’a pas répondu, donc l’appel ne peut pas être expliqué. Cela ne dit rien sur la transaction elle-même. Réessayez dans une minute.",
    wrong_network: "Ce texte est pour l’autre réseau. Changez le réseau en haut et réessayez.",
    unreadable: "Ce texte commence comme une transaction, mais il est illisible. Copiez-le de nouveau, du premier au dernier caractère.",
  },
  result: {
    title: "Ce que fait cette transaction", explained: "Expliqué", notExplained: "Non expliqué",
    step: (n, all) => `Étape ${n} sur ${all}`,
    network: (name) => `Réseau : ${name}`,
    networkChoice: "Vous avez choisi ce réseau. La transaction ne dit pas pour quel réseau elle est.",
    failed: (ledger) => `Cette transaction a échoué dans le ledger ${ledger}. Elle n’a pas fait ce qui est affiché ici. Seuls les frais ont été payés.`,
    done: (ledger) => `Cette transaction a déjà été exécutée, dans le ledger ${ledger}. Elle ne peut pas être arrêtée.`,
    from: "Compte", feeFrom: "Frais payés par", details: "Détails", contract: "Contrat", asset: "Actif", function: "Fonction",
    notesAhead: (n) => (n === 1 ? "Attention : une note vient après les valeurs." : `Attention : ${n} notes viennent après les valeurs.`),
    unknownTitle: "Ce que Readback ne sait pas",
    allKnown: "Readback a trouvé une étiquette pour chaque valeur affichée. Il ne peut pas savoir si l’autre partie est honnête.",
    omitted: (n) => (n === 1 ? "Une valeur n’a pas d’étiquette. Elle est dans l’appel complet, plus bas." : `${n} valeurs n’ont pas d’étiquette. Elles sont dans l’appel complet, plus bas.`),
    unshown: (n) => (n === 1 ? "Un élément de liste n’a pas d’étiquette. Lisez-le dans l’appel complet avant de signer." : `${n} éléments de liste n’ont pas d’étiquette. Lisez-les dans l’appel complet avant de signer.`),
    unshownMembers: (n) => (n === 1 ? "Un membre d’une valeur composée n’a pas d’étiquette. Lisez-le dans l’appel complet avant de signer." : `${n} membres de valeurs composées n’ont pas d’étiquette. Lisez-les dans l’appel complet avant de signer.`),
    unverified: (names) => `Le contrat du jeton donne lui-même le nom et l’échelle dans « ${names} ». Un contrat peut utiliser n’importe quel nom.`,
    unscaled: "L’échelle d’un jeton n’est pas connue, donc un montant est affiché comme nombre brut.",
    facts: {
      zero: "Ce nombre est 0.",
      no_practical_limit: "C’est le plus grand nombre possible, donc il n’y a pas de limite pratique.",
      in_the_past: "Cette date est passée, selon l’horloge de votre ordinateur.",
    },
    ledgerFact: {
      past: "Ce ledger est passé.",
      approx: (seconds) => `Dans environ ${approxUnit(seconds, FR_UNITS)}.`,
    },
    tokenFailed: "L’échelle d’un jeton n’a pas pu être lue depuis le réseau, donc un montant est affiché comme nombre brut.",
    differentPayer: (payer) => `Cet appel utilise l’accord de ${payer}, pas le compte qui lance cette étape.`,
    otherIssuer: (code, domain) => `Ce ${code} ne vient pas de ${domain}. Un autre compte a créé un jeton avec le même nom.`,
    issuer: (domain) => `émis par ${domain}`, issuedBy: "émis par",
    unexplained: "Readback ne peut pas dire ce que fait cette étape. Si vous ne savez pas pourquoi votre portefeuille la demande, ne signez pas.",
    noApprovalProof: "Aucune preuve ne montre quelle approbation cet appel demande, donc Readback n’explique pas l’autorisation. Si vous n’attendez pas exactement cet appel, ne signez pas.",
    checkNetwork: "Vérifiez que le réseau choisi en haut de la page est celui de cette transaction.",
    danger: "Ce type d’étape peut donner le contrôle d’un compte, ou tout son argent. Ne signez pas si vous ne savez pas exactement pourquoi.",
    operation: {
      payment: "Un paiement", createAccount: "Créer un compte", changeTrust: "Autoriser ou retirer un actif", setOptions: "Changer les réglages d’un compte",
      accountMerge: "Fermer un compte et envoyer tous ses XLM", pathPaymentStrictSend: "Un paiement avec échange", pathPaymentStrictReceive: "Un paiement avec échange",
      manageSellOffer: "Une offre de vente", manageBuyOffer: "Une offre d’achat", restoreFootprint: "Restaurer d’anciennes données de contrat", extendFootprintTtl: "Garder plus longtemps des données de contrat",
    },
    otherOperation: "Une opération du type", upload: "Envoyer ou créer un contrat",
    labels: (name) => `Étiquettes : ${name}.`,
    labelsSameCode: "Étiquettes : d’un autre contrat avec le même code.",
    otherContract: "Cette explication a été écrite pour un autre contrat qui a le même code. Le contrat de cet appel peut avoir un autre propriétaire et d’autres réglages.",
    draft: "Brouillon. Personne ne les a relues.", source: "Code source",
    permissions: "Ce que vous autorisez", permissionsLead: "Une signature approuve cette liste. Un contrat peut utiliser une permission seulement pour les appels affichés ici.",
    noPermissions: "Cette étape ne demande aucune permission de contrat.",
    by: "Permission de", unnamed: "un compte que ce texte ne nomme pas", below: "Cela autorise aussi :", delegates: "Délégué à",
    creation: "Créer un nouveau contrat. Readback n’explique pas cela.",
    expires: (ledger) => `Cette permission se termine au ledger ${ledger}.`,
    oldType: "C’est un ancien type de permission. La signature ne contient pas l’adresse du compte.",
    raw: "Appel complet", rawLead: "Ce sont les valeurs exactes. Rien ne manque.", noArguments: "Cet appel n’a pas de valeurs.", caution: "Attention",
    copy: "Copier en texte brut", copied: "Explication copiée en texte brut.", copyFailed: "Le navigateur n’a pas permis la copie. Sélectionnez le texte sur la page et copiez-le.",
    conditions: {
      title: "Conditions de la transaction",
      fee: "Frais maximum",
      innerFee: "Frais internes",
      feePayer: "Frais payés par",
      memo: "Mémo",
      noMemo: "Aucun mémo",
      memoText: "Mémo (texte)",
      memoId: "Mémo (ID)",
      memoHash: "Mémo (hash)",
      memoReturn: "Mémo (hash de retour)",
      time: "Limite de temps",
      noTimeLimit: "Aucune limite de temps",
      notBefore: (time) => `Pas avant le ${time}`,
      notAfter: (time) => `Pas après le ${time}`,
      timeRange: (from, to) => `De ${from} à ${to}`,
      ledgers: "Limite de ledgers",
      ledgerFirst: (n) => `À partir du ledger ${n}`,
      ledgerBefore: (n) => `Avant le ledger ${n}`,
      ledgerRange: (first, before) => `Du ledger ${first} à avant le ${before}`,
      sequence: "Règles de séquence",
      minSequence: (n) => `Séquence minimale du compte ${n}`,
      minAge: (seconds) => `Âge minimal ${seconds} s`,
      minLedgerGap: (n) => `Écart minimal de ${n} ledgers`,
      extraSigners: "Signataires supplémentaires requis",
      signerKind: {
        ed25519: "Clé de compte",
        pre_auth_tx: "Transaction préautorisée",
        hash_x: "Hash secret",
        signed_payload: "Données signées",
      },
    },
    classic: {
      exchange: exchangeFr,
      payment: (amount, to) => `Envoyer ${amount} à ${to}`,
      createAccount: (amount, account) => `Créer le compte ${account} avec ${amount}`,
      trustAdd: (asset, limit) => `Autoriser ${asset} jusqu’à ${limit}`,
      trustAddMax: (asset) => `Autoriser ${asset}`,
      trustRemove: (asset) => `Retirer l’autorisation pour ${asset}`,
      trustPoolAdd: (pair, limit) => `Autoriser les parts du pool ${pair} jusqu’à ${limit}`,
      trustPoolAddMax: (pair) => `Autoriser les parts du pool ${pair}`,
      trustPoolRemove: (pair) => `Retirer l’autorisation des parts du pool ${pair}`,
      setOptions: (account) => `Changer les réglages de ${account}`,
      setOptionsOne: (setting, account) => `Changer un réglage de ${account} : ${setting}`,
      setOptionsMany: (count, account) => `Changer ${count} réglages de ${account}`,
      masterWeightZeroFact: "Le poids de la clé principale passe à 0. Cette clé ne pourra plus signer de transactions pour ce compte.",
      authImmutableFact: "Le drapeau auth_immutable ne peut plus être retiré une fois activé.",
      accountMerge: (from, to) => `Fermer ${from} et envoyer tous ses XLM à ${to}`,
      from: "De",
      to: "À",
      amount: "Montant",
      funder: "Financé par",
      newAccount: "Nouveau compte",
      startingBalance: "Solde initial",
      account: "Compte",
      limit: "Limite",
      limitRemove: "0 (retirer)",
      limitMax: "Maximum",
      poolId: "ID du pool",
      poolAssets: "Actifs du pool",
      poolFee: "Frais du pool",
      closingAccount: "Compte fermé",
      destination: "Compte destinataire",
      noChanges: "Aucun réglage modifié",
      inflationDest: "Destination d’inflation",
      setFlags: "Activer les drapeaux",
      clearFlags: "Retirer les drapeaux",
      masterWeight: "Poids de la clé principale",
      lowThreshold: "Seuil bas",
      medThreshold: "Seuil moyen",
      highThreshold: "Seuil élevé",
      homeDomain: "Domaine principal",
      homeDomainClear: "(effacé)",
      signerAdd: "Définir un signataire",
      signerRemove: "Retirer un signataire",
      weight: (n) => `poids ${n}`,
      flags: {
        auth_required: "Autorisation requise",
        auth_revocable: "Autorisation révocable",
        auth_immutable: "Autorisation immuable",
        auth_clawback_enabled: "Récupération activée",
      },
    },
  },
  editor: {
    title: "Écrire des étiquettes pour un contrat",
    lead: "Un fichier d’étiquettes dit aux portefeuilles comment afficher un appel avec des mots simples. Choisissez un contrat, nommez ses valeurs et téléchargez le fichier.",
    choose: "Contrat avec un fichier d’étiquettes", own: "Ou un identifiant de contrat", load: "Charger", loading: "Chargement…",
    bad: "Un identifiant de contrat commence par C et a 56 caractères.", missing: "Ce contrat n’est pas sur le réseau choisi, ou c’est un actif Stellar, qui n’a pas besoin d’étiquettes.",
    noInterface: "Ce contrat ne publie pas son interface, donc personne ne peut écrire d’étiquettes pour lui.",
    fn: "Fonction", intent: "Ce qu’elle fait", intentHint: "Quelques mots en anglais, par exemple Send tokens.",
    auth: "Qui doit approuver", authNone: "Non indiqué",
    authHint: "À indiquer seulement après lecture du code source. Cela déclare que la fonction demande l’accord de cette adresse et d’aucune autre.",
    fields: "Valeurs à afficher", path: "Valeur", pathHint: "Le nom d’une entrée. Ajoutez des étapes avec un point, par exemple requests.0.amount.",
    label: "Étiquette", format: "Afficher comme", plain: "Tel quel",
    formats: { amount: "Montant d’un jeton", timestamp: "Date et heure", duration: "Durée", percent: "Pourcentage", bool: "Des mots pour oui ou non", enum: "Un mot pour chaque nombre" },
    token: "L’adresse du jeton est dans", self: "Ce contrat est le jeton", decimals: "Décimales", yes: "Texte pour oui", no: "Texte pour non",
    values: "Mots", valuesHint: "Un par ligne, par exemple 0=Supply.",
    add: "Ajouter une valeur", remove: (label) => `Retirer ${label}`, up: (label) => `Monter ${label}`, removeFunction: "Retirer ces étiquettes", start: "Écrire des étiquettes pour cette fonction",
    errors: "À corriger d’abord", valid: "Les étiquettes correspondent au contrat.",
    preview: "Résultat en direct", previewNote: "Avec des valeurs inventées, pas un appel réel.",
    json: "Fichier d’étiquettes", download: "Télécharger le JSON", next: "Pour le partager, ajoutez le fichier à readback-labels. Une personne doit le relire avant qu’il cesse d’être un brouillon.",
  },
  learn: {
    title: "Avant de signer",
    guide: {
      title: "Comment vérifier une transaction",
      steps: [
        "Un site web vous demande de signer. Votre portefeuille s’ouvre. Ne confirmez pas encore.",
        "Dans le portefeuille Varial (son ancien nom est Freighter), choisissez « Transaction details » (détails de la transaction). Descendez jusqu’à la ligne « XDR » et appuyez dessus. Toute la transaction est maintenant copiée.",
        "Revenez sur cette page, choisissez « Vérifier » et collez le texte. Appuyez sur « Lire la transaction ».",
        "Lisez la phrase. Comparez le montant, le type d’argent et le destinataire avec ce que vous vouliez faire.",
        "Lisez aussi la partie « Ce que Readback ne sait pas », si elle est là.",
        "Si ce n’est pas ce que vous vouliez, ou s’il n’y a pas d’explication, retournez dans votre portefeuille et choisissez « Cancel » (annuler). Si vous annulez, le portefeuille ne signe rien.",
      ],
      otherWallet: "Nous connaissons ces étapes seulement pour Varial. Dans un autre portefeuille, cherchez les détails de la transaction et un bouton pour la copier. Si vous ne le trouvez pas, demandez au service d’aide du portefeuille. Ne copiez jamais votre clé secrète ni vos mots de récupération.",
    },
    sections: [
      { title: "Ce qu’est une transaction", text: ["Une transaction est une instruction pour un livre de comptes partagé, gardé par beaucoup d’ordinateurs. Sur le réseau Stellar, elle peut envoyer de l’argent, échanger une monnaie contre une autre, ou demander une action à un programme.", "Quand le réseau l’accepte, personne ne peut revenir en arrière. Ni une banque ni un service d’aide ne peut l’annuler."] },
      { title: "Ce que signer veut dire", text: ["Votre portefeuille garde une clé secrète. Signer utilise cette clé pour dire « je suis d’accord ». La clé n’a jamais besoin de quitter votre portefeuille.", "Un site web peut demander à votre portefeuille de signer n’importe quoi. Le bouton peut dire « Recevez votre prix » alors que la transaction dit « Envoyer tout mon argent ». Lisez la transaction, pas le bouton."] },
      { title: "Ce que fait Readback", text: ["Les pilotes répètent une instruction à la tour de contrôle avant de la suivre. En anglais, cela s’appelle un readback, et cela révèle les erreurs à temps. Cette page fait la même chose avec une transaction.", "Elle lit le contenu et le compare à un fichier d’étiquettes : une liste de mots simples que quelqu’un a écrite pour un contrat. Si les deux ne correspondent pas, Readback n’affiche aucune explication."] },
      { title: "Ce qu’il ne peut pas faire", text: ["Readback ne peut pas dire si une personne ou un contrat est honnête. Une phrase claire n’est pas une recommandation.", "Si une étape n’est pas expliquée, vous ne savez pas ce qu’elle fait. Il est normal de s’arrêter là et de demander à quelqu’un."] },
      { title: "Trois habitudes utiles", text: ["Ne donnez jamais votre clé secrète ou vos mots de récupération à une personne ou à un site web. Même à un site qui propose de vous aider.", "Comparez le montant et le destinataire avec ce que vous vouliez faire.", "Si quelqu’un vous presse, arrêtez."] },
    ],
    cta: "Vérifier une transaction",
  },
};

export const MESSAGES: Record<Locale, Messages> = { en, es, fr };
