// Coach em conversa, com resposta em streaming (NDJSON).
// Entrada: { messages: [{ role, text }], context: string }
//   messages: histórico recente, terminando na pergunta atual da pessoa.
//   context: resumo montado pelo app (metas, consumo do dia, cardápio, despensa, tendência). Sem nome nem e-mail.
import { checkLimits, streamChat, type ChatTurn } from '../_shared/ai.ts';
import { requireUser } from '../_shared/auth.ts';
import { clip, corsHeaders, HttpError, serve } from '../_shared/http.ts';
import { COACH_SYSTEM } from '../_shared/prompts.ts';

serve(async (req, body) => {
  const user = await requireUser(req);
  const raw: ChatTurn[] = Array.isArray(body.messages)
    ? body.messages
        .filter((m: any) => (m?.role === 'user' || m?.role === 'assistant') && typeof m?.text === 'string' && m.text.trim())
        .map((m: any) => ({ role: m.role, text: clip(m.text, 2000) }))
    : [];
  // A API exige alternância começando pelo usuário: junta mensagens seguidas do mesmo papel.
  const turns: ChatTurn[] = [];
  for (const m of raw.slice(-14)) {
    const prev = turns[turns.length - 1];
    if (prev && prev.role === m.role) prev.text += `\n\n${m.text}`;
    else turns.push({ ...m });
  }
  while (turns.length && turns[0].role !== 'user') turns.shift();
  const last = turns.pop();
  if (!last || last.role !== 'user') throw new HttpError(400, 'Escreva sua pergunta.', 'empty');

  await checkLimits(user.id);
  const context = clip(body.context, 6000);
  const stream = streamChat({
    userId: user.id,
    fn: 'ai-coach',
    system: COACH_SYSTEM,
    history: turns,
    last: [
      { type: 'text', text: `<contexto_do_app>\n${context || 'sem dados'}\n</contexto_do_app>` },
      { type: 'text', text: last.text },
    ],
    effort: 'medium',
  });
  return new Response(stream, {
    headers: { ...corsHeaders, 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-cache' },
  });
});
