import React, { useEffect, useState } from 'react';
import { Briefcase, Clock, ShieldAlert } from 'lucide-react';
import { useEarnify } from '../context/EarnifyContext';
import { apiRequest } from '../services/api';
import { formatBDT } from '../utils/format';
import { MediaBox } from '../components/MediaBox';
import type { TaskApplication, TaskCategory, TaskItem } from '../types';

const CATEGORIES: ('All' | TaskCategory)[] = [
  'All',
  'Graphic Design',
  'Video Editing',
  'Writing',
  'Translation',
  'Data Entry',
  'Product Listing',
  'Website Testing',
  'Digital Marketing',
  'Content Preparation',
  'Other Approved Digital Services',
];

export const TasksPage: React.FC = () => {
  const { user, userDoc, language, navigate, searchQuery } = useEarnify();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [myApps, setMyApps] = useState<Record<string, TaskApplication>>({});
  const [category, setCategory] = useState<'All' | TaskCategory>('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const pub = await apiRequest('/api/public/feed');
        if (active) {
          setTasks(pub.tasks || []);
        }
        if (user) {
          const me = await apiRequest('/api/me/state', { requireAuth: true });
          if (active) {
            const map: Record<string, TaskApplication> = {};
            (me.myApplications || []).forEach((app: TaskApplication) => {
              map[app.taskId] = app;
            });
            setMyApps(map);
          }
        }
      } catch {
        // ignore
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user]);

  const filtered = tasks.filter((t) => {
    const matchCat = category === 'All' || t.category === category;
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.businessName.toLowerCase().includes(q) ||
      t.requiredSkills.join(' ').toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-8 p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold">Digital Task Marketplace</h1>
            <p className="text-sm text-[#64748B]">
              Apply for verified freelance micro-projects funded by businesses in BDT (৳). Zero deposits required.
            </p>
          </div>
          {userDoc && !userDoc.isAdult18Plus && (
            <div className="flex items-center gap-2 text-xs text-[#F59E0B] bg-[#F59E0B]/10 px-3 py-2 rounded-xl w-fit">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                Paid tasks and withdrawals are restricted to verified accounts aged{' '}
                <span className="font-mono-num">18+</span>.
              </span>
            </div>
          )}
        </div>
        <div className="md:col-span-4 min-h-[150px]">
          <MediaBox
            src="/src/assets/images/task_design_workspace_1796290127565.jpg"
            alt="Digital task workspace"
            className="w-full h-full object-cover"
            aspectClass="aspect-video md:aspect-auto md:h-full"
          />
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap border transition-colors ${
              category === cat
                ? 'bg-[#2563EB] border-[#2563EB] text-white'
                : 'bg-white dark:bg-slate-900 border-[#E7ECF3] dark:border-slate-800 text-[#64748B] hover:text-[#172033] dark:hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-44 rounded-2xl bg-white dark:bg-slate-900 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-10 text-center space-y-3">
          <Briefcase className="w-8 h-8 text-[#64748B] mx-auto" />
          <p className="text-sm font-semibold">No published tasks in this category yet</p>
          <p className="text-xs text-[#64748B]">
            Registered businesses can publish funded campaigns from the Business Hub.
          </p>
          <button
            type="button"
            onClick={() => navigate('business')}
            className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold"
          >
            Go to Business Hub
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((task) => {
            const myApp = myApps[task.id];
            return (
              <div
                key={task.id}
                className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
                    <span>
                      {task.category} · {task.businessName}
                    </span>
                    <span className="font-mono-num font-bold text-[#16A34A]">
                      {formatBDT(task.paymentPerTaskMinor, language)} / task
                    </span>
                  </div>
                  <h2 className="text-base font-bold">{task.title}</h2>
                  <p className="text-xs text-[#64748B] line-clamp-2">{task.description}</p>
                  <p className="text-[11px] text-[#64748B]">
                    Skills: {task.requiredSkills.join(', ') || 'General'}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#E7ECF3] dark:border-slate-800">
                  <div className="flex items-center gap-3 text-xs text-[#64748B] font-mono-num">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {task.deadline}
                    </span>
                    <span>{task.availableSlots} slots left</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate('task-details', task.id)}
                    className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-semibold"
                  >
                    {myApp ? `Status: ${myApp.status}` : 'View & Apply'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
