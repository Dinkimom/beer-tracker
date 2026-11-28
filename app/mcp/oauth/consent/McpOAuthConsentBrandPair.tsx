import type { McpOAuthClientBrand } from '@/lib/mcp/oauth/resolveMcpOAuthClientBrand';

import { Icon } from '@/components/Icon';
import { McpOAuthClientMark } from '@/components/McpOAuthClientMark';

import { McpOAuthBeerTrackerMark } from './McpOAuthBeerTrackerMark';

export function McpOAuthConsentBrandPair({
  beerLabel,
  brand,
  clientLabel,
}: {
  beerLabel: string;
  brand: McpOAuthClientBrand;
  clientLabel: string;
}) {
  return (
    <div className="flex items-center justify-center gap-3 sm:gap-4">
      <div className="flex flex-col items-center gap-2">
        <McpOAuthClientMark brand={brand} label={clientLabel} />
        <span className="max-w-[7.5rem] truncate text-center text-xs font-medium text-ds-text-muted">
          {clientLabel}
        </span>
      </div>

      {/* Клиент получает доступ к Beer Tracker: стрелка между знаками, на уровне их середины. */}
      <div aria-hidden className="mb-6 flex items-center gap-1.5 text-gray-300 dark:text-gray-600">
        <span className="h-px w-5 bg-current sm:w-8" />
        <Icon className="h-4 w-4 text-ds-text-muted" name="arrow-right" />
        <span className="h-px w-5 bg-current sm:w-8" />
      </div>

      <div className="flex flex-col items-center gap-2">
        <McpOAuthBeerTrackerMark label={beerLabel} />
        <span className="max-w-[7.5rem] truncate text-center text-xs font-medium text-ds-text-muted">
          {beerLabel}
        </span>
      </div>
    </div>
  );
}
