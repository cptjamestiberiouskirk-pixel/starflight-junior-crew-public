import type {CrewMember, CrewPost} from '../App';
import {CrewPortrait} from '../App';
import {CREW_ROLES, autoAssignCrewPosts, crewAssignmentAllowed, crewAssignmentSkillLabel, crewAssignmentValue, recommendedCrewForRole, type CrewAssignments as Assignments} from '../utils/crew-assignments';

/** Shared assignment controls at Starport and in the paused mission. */
export default function CrewAssignments({roster, posts, hullCritical, onAssign, onAutoAssign}: {
  roster: CrewMember[]; posts: Assignments; hullCritical: boolean;
  onAssign: (post: CrewPost, id: string | null) => void;
  onAutoAssign?: (nextPosts: Assignments) => void;
}) {
  const autoPreview = autoAssignCrewPosts(roster, posts);
  const canAutoAssign = CREW_ROLES.some(post => autoPreview[post] !== posts[post]);

  const handleAutoClick = () => {
    if (!canAutoAssign) return;
    if (onAutoAssign) {
      onAutoAssign(autoPreview);
      return;
    }
    for (const post of CREW_ROLES) {
      if (autoPreview[post] !== posts[post] && crewAssignmentAllowed(roster, posts, post, autoPreview[post])) {
        onAssign(post, autoPreview[post]);
      }
    }
  };

  return <div data-crew-assignments="true" className="space-y-2.5 sm:space-y-3 text-xs">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="space-y-1 flex-1 min-w-[200px] text-[11px] sm:text-xs leading-snug">
        <p className="text-slate-300">Each bridge role requires a different crew member. Vacate an officer's current role before moving them to another. Launch requires six living officers in six distinct roles.</p>
        <p className="text-slate-400">Options show the skill used by each role. Captain uses the total of all five skills. (Recommended) marks the strongest available conscious officer for that role; ties favor its current officer, then vitality. Recommendations never assign crew automatically.</p>
      </div>
      <button
        type="button"
        disabled={!canAutoAssign}
        onClick={handleAutoClick}
        className="shrink-0 bg-purple-600 hover:bg-purple-500 disabled:bg-slate-800 disabled:text-slate-500 text-white px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl font-black text-xs shadow transition"
      >
        Auto-Assign Recommended
      </button>
    </div>
    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 sm:gap-2.5">
      {CREW_ROLES.map(post => {
        const officer = roster.find(member => member.id === posts[post]);
        const skillLabel = crewAssignmentSkillLabel(post);
        const recommended = recommendedCrewForRole(roster,posts,post);
        return <div key={post} className="bg-slate-950/90 p-2.5 sm:p-3 rounded-2xl border border-purple-900/80 flex flex-col gap-1.5 sm:gap-2 shadow-inner">
          <div className="flex justify-between items-center gap-1 border-b border-slate-800 pb-1">
            <strong className="text-purple-300 font-extrabold text-xs sm:text-sm truncate">{post}</strong>
            <span className={`text-[10px] sm:text-xs shrink-0 ${officer && !officer.alive ? 'text-red-400 font-bold' : officer ? 'text-cyan-300 font-semibold' : 'text-slate-500'}`}>{officer ? officer.alive ? officer.race : 'DECEASED' : 'VACANT'}</span>
          </div>
          <div className="flex items-center gap-2">
            {officer ? <CrewPortrait member={officer} size="sm" inCombat={false} hullCritical={hullCritical}/> : <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center text-slate-500 shrink-0">🪑</div>}
            <div className="flex-1 min-w-0"><strong className="text-white text-[11px] sm:text-xs block truncate">{officer ? officer.name : 'No Officer'}</strong><span className="text-[10px] text-slate-400 block truncate">{officer ? `Vit: ${Math.round(officer.vitality)}%` : 'Select officer'}</span></div>
          </div>
          <select aria-label={`${post} assignment`} value={posts[post] || ''} onChange={event => {
            const id = event.target.value || null;
            if (crewAssignmentAllowed(roster,posts,post,id)) onAssign(post,id);
          }} className="bg-slate-900 border border-purple-700/60 text-white rounded-xl p-1.5 sm:p-2 text-[11px] sm:text-xs font-bold w-full min-w-0">
            <option value="">-- Vacant --</option>
            {roster.map(member => {
              const occupied = CREW_ROLES.find(other => other !== post && posts[other] === member.id);
              return <option key={member.id} value={member.id} disabled={!member.alive || !!occupied}>{skillLabel}: {crewAssignmentValue(member,post)} — {member.name} ({member.race}) - Vit: {Math.round(member.vitality)}%{recommended === member.id ? ' (Recommended)' : ''}{!member.alive ? ' - Deceased' : member.vitality <= 0 ? ' - Unconscious' : ''}{occupied ? ` - assigned: ${occupied}` : ''}</option>;
            })}
          </select>
        </div>;
      })}
    </div>
  </div>;
}
