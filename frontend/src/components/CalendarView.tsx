import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  User,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { Customer } from '../types';

interface CalendarViewProps {
  customers: Customer[];
}

interface EventItem {
  id: string;
  title: string;
  date: string;
  time: string;
  type: 'renewal' | 'meeting' | 'payment' | 'delivery';
  client: string;
}

const INITIAL_EVENTS: EventItem[] = [
  {
    id: 'evt-1',
    title: 'Microsoft 365 Renewal Due',
    date: '2025-05-15',
    time: '10:00 AM',
    type: 'renewal',
    client: 'Md. Munna Islam',
  },
  {
    id: 'evt-2',
    title: 'Enterprise Server Migration Sync',
    date: '2025-05-18',
    time: '02:30 PM',
    type: 'meeting',
    client: 'Tanvir Hossain',
  },
  {
    id: 'evt-3',
    title: 'Invoice Payment Due Reminder',
    date: '2025-05-20',
    time: '11:00 AM',
    type: 'payment',
    client: 'Rahim Rahman',
  },
  {
    id: 'evt-4',
    title: 'Software License Delivery',
    date: '2025-05-22',
    time: '04:00 PM',
    type: 'delivery',
    client: 'Ayesha Siddiqua',
  },
];

export const CalendarView: React.FC<CalendarViewProps> = ({ customers }) => {
  const [currentMonth, setCurrentMonth] = useState('May 2025');
  const [events, setEvents] = useState<EventItem[]>(INITIAL_EVENTS);
  const [selectedDate, setSelectedDate] = useState('15');

  const daysInMonth = Array.from({ length: 31 }, (_, i) => i + 1);

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1600px] mx-auto animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <CalendarIcon className="w-6 h-6 text-blue-600" />
            <span>Schedule & Appointments</span>
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Manage subscription renewals, client meetings, and payment deadlines
          </p>
        </div>

        <button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-colors shadow-xs">
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Add Event</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar Grid */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">{currentMonth}</h3>
            <div className="flex items-center gap-2">
              <button className="p-2 rounded-xl border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button className="p-2 rounded-xl border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-gray-400 mb-2">
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {daysInMonth.map((day) => {
              const dayStr = day.toString();
              const isSelected = selectedDate === dayStr;
              const hasEvent = day === 15 || day === 18 || day === 20 || day === 22;

              return (
                <button
                  key={day}
                  onClick={() => setSelectedDate(dayStr)}
                  className={`h-16 rounded-xl p-1.5 flex flex-col justify-between text-xs transition-all border ${
                    isSelected
                      ? 'bg-blue-600 text-white border-blue-600 font-bold shadow-sm shadow-blue-600/30'
                      : 'bg-gray-50 dark:bg-slate-800/50 border-gray-200 dark:border-slate-800 text-gray-900 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="self-end text-[11px]">{day}</span>
                  {hasEvent && (
                    <span
                      className={`w-2 h-2 rounded-full self-start ${
                        isSelected ? 'bg-white' : 'bg-blue-600'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Upcoming Events Panel */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white mb-4">
              Upcoming Events & Tasks
            </h3>
            <div className="space-y-3">
              {events.map((evt) => (
                <div
                  key={evt.id}
                  className="p-3.5 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700/60 space-y-1.5"
                >
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-bold text-gray-900 dark:text-white">
                      {evt.title}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        evt.type === 'renewal'
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                          : evt.type === 'meeting'
                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      }`}
                    >
                      {evt.type}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-gray-400" />
                      {evt.time}
                    </span>
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-gray-400" />
                      {evt.client}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
