// The element attributes read into module props, including JSON guard policies with length and attachment limits.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moduleProps } from './moduleAttributes.ts';

function fakeElement(attributes: Record<string, string>): HTMLElement {
  return {
    localName: 'aiconnect-chat',
    getAttribute: (name: string) => (name in attributes ? attributes[name] : null),
  } as unknown as HTMLElement;
}

test('guards attribute accepts maxAttachmentText alongside other GuardPolicy fields', () => {
  const policy = {
    maxInputLength: 1000,
    maxAttachmentText: 50000,
    scope: 'books',
    allowedLinkHosts: ['example.com'],
  };
  const props = moduleProps(fakeElement({ guards: JSON.stringify(policy) }));
  assert.deepEqual(props.guards, policy);
});

test('guards attribute rejects non-positive or non-integer maxAttachmentText', () => {
  const originalError = console.error;
  console.error = () => undefined;
  try {
    assert.equal(moduleProps(fakeElement({ guards: '{"maxAttachmentText":0}' })).guards, undefined);
    assert.equal(moduleProps(fakeElement({ guards: '{"maxAttachmentText":1.5}' })).guards, undefined);
  } finally {
    console.error = originalError;
  }
});
