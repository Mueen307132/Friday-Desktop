import React from 'react';
import clsx from 'clsx';

type TextVariantsType =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'p'
  | 'span'
  | 'label'
  | 'blockquote'
  | 'small'
  | 'strong'
  | 'em'
  | 'a';

// Default Tailwind utility classes per element
const defaultClasses: Record<TextVariantsType, string> = {
  h1: ' text-2xl md:text-3xl font-semibold text-[#0d1117]',
  h2: ' text-3xl font-bold',
  h3: ' text-xl font-bold',
  h4: '  font-bold ',
  h5: ' text-sm',
  h6: '',
  p: 'text-sm  text-[#5a6070]',
  span: ' text-sm text-primary hover:underline  cursor-pointer underline',
  label: 'text-[14px] font-[400] text-[#4D4D4D] ',
  blockquote: '',
  small: '',
  strong: '',
  em: 's',
  a: 'text-sm text-blue-800 hover:underline ',
};

interface TextElementProps extends React.HTMLAttributes<HTMLElement> {
  as?: TextVariantsType;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const TextElement: React.FC<TextElementProps> = ({
  as = 'p',
  children,
  className,
  style,
  ...rest
}) => {
  const Component = as;
  const defaultClass = defaultClasses[as] || '';

  return (
    <Component
      className={`${clsx(defaultClass, className)} `}
      style={style}
      {...rest}
    >
      {children}
    </Component>
  );
};

export default TextElement;
