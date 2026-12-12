const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');
const structuralNodes = new Set([
  'IfStatement',
  'ForStatement',
  'ForInStatement',
  'ForOfStatement',
  'WhileStatement',
  'DoWhileStatement',
  'SwitchStatement',
  'CatchClause',
  'ConditionalExpression',
]);
const functionNodes = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
]);

// AST 순회 키의 자식 노드 수집.
function getChildren(node, visitorKeys) {
  return (visitorKeys[node.type] ?? [])
    .flatMap((key) => {
      const value = node[key];

      return Array.isArray(value) ? value : [value];
    })
    .filter(Boolean);
}

// 복잡도에 반영할 논리 분기 판별.
function isLogicalBranch(node) {
  const isLogicalExpression = node.type === 'LogicalExpression';

  return isLogicalExpression && node.operator !== '??';
}

// 추가 분기와 점프의 복잡도 계산.
function getExtraBranchCost(node) {
  const hasElseBranch = node.type === 'IfStatement' && node.alternate !== null;
  const hasLabelledJump =
    ['BreakStatement', 'ContinueStatement'].includes(node.type) && node.label !== null;

  return Number(hasElseBranch) + Number(hasLabelledJump) + Number(isLogicalBranch(node));
}

// 복잡도: 논리 연산자별 가산.
function measureNode(node, visitorKeys, nesting) {
  const isNestedFunction = functionNodes.has(node.type);

  if (isNestedFunction) {
    return 0;
  }

  const isStructural = structuralNodes.has(node.type);
  const structuralCost = isStructural ? nesting + 1 : 0;
  const childNesting = nesting + Number(isStructural);
  const childCost = getChildren(node, visitorKeys).reduce(
    (total, child) => total + measureNode(child, visitorKeys, childNesting),
    0,
  );

  return structuralCost + getExtraBranchCost(node) + childCost;
}

// 의미가 붙은 불리언 조건인지 확인.
function isBooleanReference(node) {
  const isIdentifier = node.type === 'Identifier';
  const isNegatedIdentifier =
    node.type === 'UnaryExpression' && node.operator === '!' && node.argument.type === 'Identifier';

  return isIdentifier || isNegatedIdentifier;
}

const cognitiveComplexity = {
  meta: {
    type: 'suggestion',
    schema: [{ type: 'integer', minimum: 0 }],
    messages: { excessive: '인지 복잡도 {{score}}: 함수 분리로 {{maximum}} 이하를 유지하세요.' },
  },
  // 함수 복잡도 검사기 등록.
  create(context) {
    const maximum = context.options[0] ?? 5;

    // 함수 복잡도가 기준을 넘으면 보고.
    function checkFunction(node) {
      const score = measureNode(node.body, context.sourceCode.visitorKeys, 0);
      const exceedsMaximum = score > maximum;

      if (!exceedsMaximum) {
        return;
      }

      context.report({ node, messageId: 'excessive', data: { score, maximum } });
    }

    return {
      FunctionDeclaration: checkFunction,
      FunctionExpression: checkFunction,
      ArrowFunctionExpression: checkFunction,
    };
  },
};

const booleanCondition = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { named: 'if 조건을 의미 있는 boolean 변수로 분리하세요.' },
  },
  // 조건 변수 검사기 등록.
  create(context) {
    return {
      // if 조건을 이름 있는 값으로 분리했는지 검사.
      IfStatement(node) {
        const hasBooleanReference = isBooleanReference(node.test);

        if (hasBooleanReference) {
          return;
        }

        context.report({ node: node.test, messageId: 'named' });
      },
    };
  },
};

const loopNodes = new Set([
  'ForStatement',
  'ForInStatement',
  'ForOfStatement',
  'WhileStatement',
  'DoWhileStatement',
]);

// 함수 내부에서 중첩된 구조 탐색.
function hasStructuralAncestor(node, types) {
  const ancestors = [];
  let parent = node.parent;

  while (parent) {
    ancestors.push(parent);
    parent = parent.parent;
  }
  const boundary = ancestors.findIndex((ancestor) => functionNodes.has(ancestor.type));
  const scope = boundary < 0 ? ancestors : ancestors.slice(0, boundary);

  return scope.some((ancestor) => types.has(ancestor.type));
}

// 중첩 구조를 검사하는 규칙 생성.
function nestingRule(types, message) {
  return {
    meta: { type: 'suggestion', schema: [], messages: { nested: message } },
    // 중첩 검사 대상 노드 등록.
    create(context) {
      // 중첩 구조를 발견하면 보고.
      function check(node) {
        const nested = hasStructuralAncestor(node, types);

        if (!nested) {
          return;
        }
        context.report({ node, messageId: 'nested' });
      }

      return Object.fromEntries([...types].map((type) => [type, check]));
    },
  };
}

const noInlineStyles = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { inline: '스타일은 .styles.ts로 분리하고 import해서 사용하세요.' },
  },
  // 인라인 스타일 검사기 등록.
  create(context) {
    return {
      // JSX 속성의 인라인 스타일을 검사.
      JSXAttribute(node) {
        const styleAttribute = ['style', 'contentContainerStyle', 'screenOptions'].includes(
          node.name.name,
        );
        const expression = node.value?.expression;
        const inline =
          styleAttribute &&
          ['ObjectExpression', 'ArrayExpression', 'ArrowFunctionExpression'].includes(
            expression?.type,
          );

        if (!inline) {
          return;
        }
        context.report({ node, messageId: 'inline' });
      },
    };
  },
};

const projectRules = {
  rules: {
    'cognitive-complexity': cognitiveComplexity,
    'boolean-condition': booleanCondition,
    'no-nested-loops': nestingRule(loopNodes, '중첩 반복문은 인덱스 또는 단일 순회로 분리하세요.'),
    'no-nested-if': nestingRule(
      new Set(['IfStatement']),
      '중첩 if 대신 early return으로 분리하세요.',
    ),
    'no-inline-styles': noInlineStyles,
  },
};

module.exports = defineConfig([
  expo,
  { ignores: ['dist/**', '.expo/**', '.cache/**'] },
  {
    files: ['src/**/*.{ts,tsx}', 'app.config.js', 'eslint.config.js'],
    plugins: { project: projectRules },
    rules: {
      'project/cognitive-complexity': ['error', 4],
      'project/boolean-condition': 'error',
      'project/no-nested-loops': 'error',
      'project/no-nested-if': 'error',
      'project/no-inline-styles': 'error',
      'no-nested-ternary': 'error',
      'no-else-return': ['error', { allowElseIf: false }],
      curly: ['error', 'all'],
      'padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: '*', next: 'return' },
        { blankLine: 'always', prev: ['const', 'let'], next: '*' },
        { blankLine: 'any', prev: ['const', 'let'], next: ['const', 'let'] },
        { blankLine: 'always', prev: '*', next: 'function' },
      ],
    },
  },
  {
    files: [
      'src/app/**/*.tsx',
      'src/features/**/components/**/*.tsx',
      'src/features/**/screens/**/*.tsx',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/database/**', '**/controllers/**'],
              message: 'UI 명령은 액션 훅을 통해 실행하세요.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/features/**/services/**/*.ts', 'src/services/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'react',
                'react-native',
                'expo-*',
                '**/components/**',
                '**/screens/**',
                '**/hooks/**',
                '**/controllers/**',
                '**/stores/**',
                '**/database/**',
                '**/data/**',
              ],
              allowTypeImports: true,
              message: '순수 업무 규칙은 UI·상태 저장소·외부 IO에 의존하지 않습니다.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/stores/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: ['**/database/**', '**/controllers/**', '**/services/**', '**/hooks/**'] },
      ],
    },
  },
  {
    files: ['src/features/**/hooks/*Actions.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react',
              importNames: ['useState', 'useEffect', 'useLayoutEffect'],
              message: '액션 훅은 상태와 생명주기를 소유하지 않습니다.',
            },
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'CallExpression[callee.name=/^(usePlanner|useNoteSelectionStore|ui)$/]',
          message: '액션 훅에서는 구독 대신 getState()로 최신 상태를 읽으세요.',
        },
      ],
    },
  },
]);
