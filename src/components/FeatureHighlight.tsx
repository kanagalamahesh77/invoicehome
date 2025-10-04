import { ReactNode } from 'react';

type FeatureProps = {
  icon: ReactNode;
  title: string;
  description: string;
  color: string;
};

export default function FeatureHighlight({ icon, title, description, color }: FeatureProps) {
  return (
    <div className={`rounded-xl shadow-md border dark:border-gray-700 p-6 text-center transition-all duration-300 hover:shadow-xl hover:scale-[1.03] ${color}`}>
      <div className="flex justify-center mb-3">{icon}</div>
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h3>
      <p className="mt-2 text-gray-600 dark:text-slate-400 text-sm">{description}</p>
    </div>
  );
}
