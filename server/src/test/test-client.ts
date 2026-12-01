import type { app } from '../app';

type RuntimeHttp = Awaited<ReturnType<typeof app.createRuntime>>['http'];

type GraphqlResponse<T> = {
  readonly data?: T;
  readonly errors?: readonly { message: string }[];
};

/** A signed-in browser session against the in-process app: keeps Better Auth's cookie. */
export class TestSession {
  private constructor(
    private readonly http: RuntimeHttp,
    private readonly cookie: string,
  ) {}

  static async signUp(
    http: RuntimeHttp,
    user: { email: string; name: string },
  ): Promise<TestSession> {
    const res = await http.request('/api/auth/sign-up/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://localhost' },
      body: JSON.stringify({ ...user, password: 'correct-horse-battery' }),
    });
    if (res.status !== 200) throw new Error(`sign-up failed: ${res.status} ${await res.text()}`);
    const cookie = res.headers
      .getSetCookie()
      .map((value) => value.split(';')[0])
      .join('; ');
    return new TestSession(http, cookie);
  }

  request(query: string, variables: Record<string, unknown> = {}): Promise<Response> {
    return graphqlRequest(this.http, query, variables, { cookie: this.cookie });
  }

  async graphql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
    const res = await this.request(query, variables);
    const text = await res.text();
    const body: GraphqlResponse<T> = JSON.parse(text);
    if (body.errors !== undefined || body.data === undefined) {
      throw new Error(`GraphQL ${res.status}: ${text}`);
    }
    return body.data;
  }
}

export const graphqlRequest = (
  http: RuntimeHttp,
  query: string,
  variables: Record<string, unknown> = {},
  headers: Record<string, string> = {},
): Promise<Response> =>
  http.request('/graphql', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify({ query, variables }),
  });
