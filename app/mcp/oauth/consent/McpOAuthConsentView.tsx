'use client';

import type { McpOAuthClientBrand } from '@/lib/mcp/oauth/resolveMcpOAuthClientBrand';

import { AuthBackground, AuthCard } from '@/components/AuthScreenChrome';
import { Button } from '@/components/Button';
import { useI18n } from '@/contexts/LanguageContext';
import { MCP_OAUTH_SCOPE } from '@/lib/mcp/oauth/constants';

import { McpOAuthConsentBrandPair } from './McpOAuthConsentBrandPair';

export function McpOAuthConsentView({
  brand,
  clientId,
  clientLabel,
  codeChallenge,
  codeChallengeMethod,
  redirectUri,
  resource,
  scope,
  state,
}: {
  brand: McpOAuthClientBrand;
  clientId: string;
  clientLabel: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  redirectUri: string;
  resource: string;
  scope: string;
  state: string;
}) {
  const { t } = useI18n();

  return (
    <AuthBackground>
      <AuthCard
        centered
        description={t('mcpOAuth.consent.body', { client: clientLabel, scope: MCP_OAUTH_SCOPE })}
        media={
          <McpOAuthConsentBrandPair
            beerLabel={t('mcpOAuth.consent.beerTrackerLabel')}
            brand={brand}
            clientLabel={clientLabel}
          />
        }
        title={t('mcpOAuth.consent.title')}
      >
        <p className="rounded-lg border border-ds-border-subtle bg-gray-50 px-3 py-2.5 text-sm text-ds-text-muted dark:bg-gray-900/40">
          {t('mcpOAuth.consent.connectHint')}
        </p>

        <form action="/api/oauth/authorize" className="mt-6 flex gap-3" method="post">
          <input name="client_id" type="hidden" value={clientId} />
          <input name="redirect_uri" type="hidden" value={redirectUri} />
          <input name="code_challenge" type="hidden" value={codeChallenge} />
          <input name="code_challenge_method" type="hidden" value={codeChallengeMethod} />
          <input name="scope" type="hidden" value={scope} />
          {state ? <input name="state" type="hidden" value={state} /> : null}
          {resource ? <input name="resource" type="hidden" value={resource} /> : null}

          <Button className="h-10" fullWidth name="decision" type="submit" value="deny" variant="outline">
            {t('mcpOAuth.consent.deny')}
          </Button>
          <Button className="h-10" fullWidth name="decision" type="submit" value="approve" variant="primary">
            {t('mcpOAuth.consent.allow')}
          </Button>
        </form>
      </AuthCard>
    </AuthBackground>
  );
}
