import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hoverable?: boolean;
  glow?: boolean;
  noPadding?: boolean;
  onClick?: () => void;
}

export const Card: React.FC<CardProps> & {
  Header: React.FC<{ children: React.ReactNode; className?: string }>;
  Body: React.FC<{ children: React.ReactNode; className?: string }>;
  Footer: React.FC<{ children: React.ReactNode; className?: string }>;
} = ({
  children,
  className = '',
  hoverable = false,
  glow = false,
  noPadding = false,
  onClick,
}) => {
  const baseStyles = 'rounded-3xl border border-[#FFD6A5]/30 bg-white text-[#2D3748] shadow-premium relative overflow-hidden transition-all duration-300';
  const hoverStyles = hoverable ? 'hover:scale-[1.01] hover:border-[#7BC8A4]/35 hover:bg-[#FFFDF8] hover:shadow-2xl cursor-pointer active:scale-99' : '';
  const glowStyles = glow ? 'before:absolute before:top-0 before:left-0 before:right-0 before:h-1 before:bg-gradient-to-r before:from-[#7BC8A4] before:to-[#A8D8EA] shadow-[#7BC8A4]/5 shadow-2xl' : '';
  const paddingStyles = noPadding ? '' : 'p-6';

  return (
    <div
      onClick={onClick}
      className={`${baseStyles} ${hoverStyles} ${glowStyles} ${paddingStyles} ${className}`}
    >
      {children}
    </div>
  );
};

const CardHeader: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  return (
    <div className={`flex items-center justify-between border-b border-[#FFD6A5]/20 pb-4 mb-4 ${className}`}>
      {children}
    </div>
  );
};

const CardBody: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  return <div className={`flex-1 ${className}`}>{children}</div>;
};

const CardFooter: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  return (
    <div className={`flex items-center justify-end border-t border-[#FFD6A5]/20 pt-4 mt-4 ${className}`}>
      {children}
    </div>
  );
};

Card.Header = CardHeader;
Card.Body = CardBody;
Card.Footer = CardFooter;

export default Card;
