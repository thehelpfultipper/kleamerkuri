export interface IResumeEducation {
  school: string;
  degree: string;
  honors?: string;
}

export interface IResumeExperience {
  title: string;
  company: string;
  location: string;
  dates: string;
  desc: string[];
}

export interface IResume {
  summary: string;
  experience: IResumeExperience[];
  education?: IResumeEducation;
}

export interface IPost {
  title: string;
  image: string;
  date: string;
  link: string;
  featured: string;
}

export interface IHelperLinks {
  [key: string]: {
    url: string;
    text: string;
  };
}

export interface IEveAction {
  label: string;
  url: string;
  type: 'demo' | 'blog' | 'resume' | 'contact' | 'external';
}
