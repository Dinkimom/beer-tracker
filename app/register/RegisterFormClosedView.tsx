'use client';

import Link from 'next/link';

import {
  AuthBackground,
  AuthCard,
  authTextLinkClassName,
} from '@/components/AuthScreenChrome';

interface RegisterFormClosedViewProps {
  signInHref: string;
  t: (key: string) => string;
}

export function RegisterFormClosedView({ signInHref, t }: RegisterFormClosedViewProps) {
  return (
    <AuthBackground>
      <AuthCard
        description={t('productAuth.register.closedDescription')}
        footer={
          <>
            {t('productAuth.register.closedSignInPrompt')}{' '}
            <Link className={authTextLinkClassName} href={signInHref}>
              {t('productAuth.register.signInLink')}
            </Link>
          </>
        }
        title={t('productAuth.register.closedTitle')}
      />
    </AuthBackground>
  );
}
