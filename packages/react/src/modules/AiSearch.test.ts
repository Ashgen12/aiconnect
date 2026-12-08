// AiSearch renders the TensorPass subscription offer in place of the generic error when a TensorPass
// web account receives a `plan_inactive` refusal, matching Conversation.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { transformSync } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { AiConnect, ConnectionState } from '@tensorpass/aiconnect';
import { builtInWebMessages } from '../webAccountMessages.ts';
import type { ModuleChat } from './parts/useModuleChat.ts';

registerHooks({
  load(url, context, nextLoad) {
    if (!url.endsWith('.tsx')) {
      return nextLoad(url, context);
    }
    const source = readFileSync(fileURLToPath(url), 'utf8');
    const { code } = transformSync(source, { loader: 'tsx', jsx: 'automatic', format: 'esm' });
    return { format: 'module', source: code, shortCircuit: true };
  },
});

const { AiConnectProvider } = await import('../AiConnectProvider.tsx');
const { offersPlan, PlanOffer } = await import('./parts/PlanOffer.tsx');
const { SearchResult } = await import('./AiSearch.tsx');

const NO_ACTION = () => undefined;

const tensorPassConnected: ConnectionState = {
  status: 'connected',
  providerName: 'TensorPass',
  model: 'quick',
  account: 'tensorpass',
  session: {} as never,
};

const openRouterConnected: ConnectionState = {
  status: 'connected',
  providerName: 'OpenRouter',
  model: 'openrouter/auto',
  account: 'openrouter',
  session: {} as never,
};

function fakeClient(state: ConnectionState): AiConnect {
  return {
    state,
    subscribe: () => NO_ACTION,
    planAccess: () => null,
  } as unknown as AiConnect;
}

function fakeChat(error: string | null): ModuleChat {
  return {
    turns: [{ question: 'A calm book', answer: '', tools: [] }],
    send: async () => undefined,
    ask: NO_ACTION,
    stop: NO_ACTION,
    reset: NO_ACTION,
    dropFailedTurn: NO_ACTION,
    retry: NO_ACTION,
    busy: false,
    error,
    refusal: 'account_limit',
    connected: true,
    reads: { image: true, pdf: false },
    dictation: null,
    linkAllowed: () => false,
    pendingQuestion: null,
    stopped: [],
  };
}

test('offersPlan matches only plan_inactive on a connected TensorPass web account', () => {
  assert.equal(offersPlan('plan_inactive', tensorPassConnected), true);
  assert.equal(offersPlan('plan_inactive', openRouterConnected), false);
  assert.equal(offersPlan('account_limit', tensorPassConnected), false);
  assert.equal(offersPlan('plan_inactive', { status: 'checking' }), false);
});

test('PlanOffer and SearchResult render inside AiConnectProvider', () => {
  const offerHtml = renderToStaticMarkup(createElement(AiConnectProvider, {
    client: fakeClient(tensorPassConnected),
    children: createElement(PlanOffer, { onActive: NO_ACTION }),
  }));
  assert.ok(offerHtml.includes('aic-plan-offer'), offerHtml);
  assert.ok(offerHtml.includes(builtInWebMessages.en.plan.title), offerHtml);

  const errorHtml = renderToStaticMarkup(createElement(AiConnectProvider, {
    client: fakeClient(tensorPassConnected),
    children: createElement(SearchResult, { chat: fakeChat('Rate limit reached') }),
  }));
  assert.ok(errorHtml.includes('aic-error'), errorHtml);
  assert.ok(errorHtml.includes('Rate limit reached'), errorHtml);
});
