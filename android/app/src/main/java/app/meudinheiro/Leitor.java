package app.meudinheiro;

/** Decide se o texto de uma notificação é um gasto. Sem Android aqui, pra dar pra testar. */
final class Leitor {
    private static final java.util.regex.Pattern VALOR = java.util.regex.Pattern.compile("R\\$\\s*(\\d{1,3}(?:\\.\\d{3})+|\\d+)(?:,(\\d{2}))?");
    private static final java.util.regex.Pattern GASTO = java.util.regex.Pattern.compile("compra|pix enviad|enviou|voc[êe] pagou|pagamento (realizado|efetuado|feito|aprovado)|transfer[êe]ncia (enviada|realizada)|d[ée]bito", java.util.regex.Pattern.CASE_INSENSITIVE | java.util.regex.Pattern.UNICODE_CASE);
    private static final java.util.regex.Pattern FORA = java.util.regex.Pattern.compile("receb|estorn|reembols|cancelad|recusad|negad|n[ãa]o autorizad|fatura|limite|empr[ée]stimo|oferta|desconto|cashback|ganhe|aproveite|vence|agendad", java.util.regex.Pattern.CASE_INSENSITIVE | java.util.regex.Pattern.UNICODE_CASE);

    private Leitor() { }

    /** Valor do gasto, ou -1 se não for um gasto. */
    static double valor(String t) {
        if (t == null || !GASTO.matcher(t).find() || FORA.matcher(t).find()) return -1;
        java.util.regex.Matcher m = VALOR.matcher(t);
        if (!m.find()) return -1;
        double v = Double.parseDouble(m.group(1).replace(".", "") + "." + (m.group(2) == null ? "00" : m.group(2)));
        return v > 0 ? v : -1;
    }
}
