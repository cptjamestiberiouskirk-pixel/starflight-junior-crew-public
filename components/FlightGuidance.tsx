import React from 'react';
import {type HintContext} from '../utils/presentation-polish';
import {type TutorialContext} from '../utils/onboard-tutorial';
import OnboardGuide from './OnboardGuide';
import {type TutorialSave} from '../utils/tutorial-save';
import {type StoryContext} from '../utils/story-tutorial';
export default function FlightGuidance(props:HintContext&{tutorial:TutorialContext;storyContext?:StoryContext;missionKey:string;voiceVolume:number;paused:boolean;missionRevision:number;initialGuide?:TutorialSave;onGuideChange:(guide:TutorialSave)=>void}){
 return <OnboardGuide key={props.missionRevision} context={props.tutorial} storyContext={props.storyContext} hint={props} missionKey={props.missionKey} volume={props.voiceVolume} paused={props.paused} initialGuide={props.initialGuide} onGuideChange={props.onGuideChange}/>;
}
