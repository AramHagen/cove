import { whenMockApiReady } from '@/lib/mock-api';

// Runs in the browser before the app starts. Starting the mock API here gets
// it ready as early as possible; requests also wait for it (see coveApi).
void whenMockApiReady();
