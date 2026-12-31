import { MessageCircleQuestion } from 'lucide-react';
import { PRIORITIES } from '@/lib/schemas';
import type { Question } from '@/types/brief';
import { CopyButton } from './CopyButton';
import { Panel } from './RequirementCard';

const STYLE = { critical: 'bg-ice text-obsidian', important: 'bg-violet/25 text-violet-200', optional: 'bg-white/10 text-slate-300' };

export function ClientQuestions({ questions }: { questions: Question[] }) {
  return (
    <Panel id="questions" title="Client questions" note="Ask these before you commit." icon={<MessageCircleQuestion size={18} className="text-violet" />} count={questions.length}>
      {questions.length > 0 && <CopyButton label="Copy questions" text={() => questions.map((q, i) => `${i + 1}. ${q.question}`).join('\n')} />}
      {PRIORITIES.map((p) => {
        const group = questions.filter((q) => q.priority === p);
        return group.length > 0 && (
          <div key={p} className="mt-4">
            <h4><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STYLE[p]}`}>{p}</span></h4>
            <ul className="mt-2 divide-y divide-line">
              {group.map((q) => (
                <li key={q.question} className="py-2 text-sm"><p className="font-medium">{q.question}</p><p className="text-mist">{q.reason}</p></li>
              ))}
            </ul>
          </div>
        );
      })}
      {!questions.length && <p className="text-sm text-mist">No questions generated.</p>}
    </Panel>
  );
}
