import React from 'react';
import {registerRoot, Composition} from 'remotion';
import {Video} from './Video.jsx';

registerRoot(() => (
  <Composition id="Explainer" component={Video} width={1080} height={1920} fps={30} durationInFrames={600}
    defaultProps={{timeline: [], captions: [], total: 600, colors: {}, style: 'paper', language: 'fr'}}
    calculateMetadata={({props}) => ({durationInFrames: props.total})} />
));
