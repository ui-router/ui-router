<h1>
  UI-Router Redux
  &nbsp;
  <a href="https://www.npmjs.org/package/@uirouter/redux">
    <img src="https://img.shields.io/npm/v/@uirouter/redux.svg?style=flat-square">
  </a>
  <a href="https://travis-ci.org/ui-router/redux">
    <img src="https://img.shields.io/travis/ui-router/redux/master.svg?style=flat-square">
  </a>
</h1>

Keep UI-Router and Redux state in sync.

## Introduction

UI-Router works well combined with Redux.
You just need to `connect()` your routed components and they can access the application state as you would expect, as well as dispatch actions.

But you might want to do some more advanced stuff, like leveraging router transitions as actions for your reducers, or trigger router transitions via redux actions.

What you can do with this library:

* Dispatch a Redux action each time a transition occurs
* Keep transitioning information in Redux state
* Trigger router transitions via Redux actions

## How it works

The library exposes a *core* `UI-Router plugin`, a `reducer`, a `middleware` and an `action creator`.
The *core* is framework agnostic, works directly with Redux and UI-Router and can be used anywhere.

It also exposes framework specific components to help integrate better the plugin in your applications.
The current framework implementations are:

* React

## Getting started

Depending on the framework you're using, the initial boilerplate may differ a bit.

### Installation

The package is published on the npm registry and can be installed with npm.

```bash
npm install @uirouter/redux
```

### React

```jsx
import { pushStateLocationPlugin, UIRouterReact, UIView } from '@uirouter/react';
import { createRouterMiddleware, routerReducer } from '@uirouter/redux';
import { ConnectedUIRouter } from '@uirouter/redux/lib/react';
import { applyMiddleware, combineReducers, createStore } from 'redux';
import { Provider } from 'react-redux';

// Instantiate the Router
const router = new UIRouterReact();

// Create the Redux middleware by passing it
const routerMiddleware = createRouterMiddleware(router);

// Create the Redux reducer
const reducer = combineReducers({
  // ... your reducers
  router: routerReducer,
});

// And finally create the Redux store
const store = createStore(reducer, applyMiddleware(routerMiddleware));

// Use the ConnectedUIRouter component and pass it the
// router instance. It will get the Redux store from
// the React Context and apply the plugin for you
const app = (
  <Provider store={store}>
    <ConnectedUIRouter
      router={router}
      plugins={[pushStateLocationPlugin]}
      states={states}
    >
      <UIView />
    </ConnectedUIRouter>
  </Provider>
);
```

## Development

Clone the monorepo and install its dependencies from the repository root:

```bash
npm ci --ignore-scripts
```

Run the React example from the same root install:

```bash
npm run start --workspace @uirouter/internal-plugins-redux-examples-react
```

## Building the library

Run the package's build script through the root workspace:

```bash
npm run build --workspace @uirouter/redux
```

## Issues

[Report an issue](https://github.com/ui-router/ui-router/issues/new/choose) · [Browse open issues](https://github.com/ui-router/ui-router/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22pkg%3Aredux%22)
