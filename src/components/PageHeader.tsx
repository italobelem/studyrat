import React from 'react';

interface PageHeaderProps {
  title: string;
  subtitle: string;
  ratImage: string;
  ratAlt: string;
  action?: React.ReactNode;
}

/**
 * Cabeçalho editorial unificado com o ratinho integrado naturalmente ao layout
 * (usa mix-blend-multiply sobre superfície pastel para eliminar qualquer caixa branca solta).
 */
export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  ratImage,
  ratAlt,
  action,
}) => {
  return (
    <div className="bg-gradient-to-r from-[#FAF0F3] via-[#FDF6F8] to-white border border-[#F0DCE2] rounded-2xl px-5 py-4 sm:px-6 sm:py-5 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-4 sm:gap-5 min-w-0">
        <div className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 flex items-center justify-center">
          <img
            src={ratImage}
            alt={ratAlt}
            className="w-full h-full object-contain mix-blend-multiply select-none"
          />
        </div>
        <div className="min-w-0">
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#3B2630] leading-tight">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-[#7C636F] mt-1 leading-relaxed">
            {subtitle}
          </p>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};
