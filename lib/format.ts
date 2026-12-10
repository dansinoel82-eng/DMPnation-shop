export const F = (n: number) => new Intl.NumberFormat("fr-FR").format(n).replace(/\s/g, " ") + " F CFA";
export const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const ORDER_STATUS: Record<string, string> = { recue: "Reçue", confirmee: "Confirmée", preparation: "En préparation", livraison: "En livraison", livree: "Livrée", annulee: "Annulée" };
export const PAY_STATUS: Record<string, string> = { en_attente: "En attente", paye: "Payé", echoue: "Échoué", rembourse: "Remboursé", partiellement_rembourse: "Partiellement remboursé" };
export const dt = (d: string | Date) => new Date(d).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
