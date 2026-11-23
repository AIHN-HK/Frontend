import { describe,it,expect } from 'vitest';
import { careerSchema,hollandRecommendationVersion,profileSchema,recommendationSchema,runSchema } from '@/modules/career-platform/model/contracts';
describe('sourced career and explanation contracts',()=>{
  it('accepts internal careers without inventing an external source',()=>{
    const career={id:'39e618bc-40d7-4bdd-a420-9a5270b20562',title:'Lập trình viên',description:'Phát triển phần mềm',sourceKind:'internal',sourceVersion:'Biên tập nội bộ',sourceUrl:null,active:false,revision:1,skills:[],tasks:['Viết phần mềm'],education:null,imageUrl:null,imageAlt:null,riasec:{R:0,I:7,A:2,S:1,E:2,C:3}};
    expect(careerSchema.safeParse(career).success).toBe(true);
    expect(careerSchema.safeParse({...career,sourceKind:'external'}).success).toBe(false);
    expect(careerSchema.safeParse({...career,sourceUrl:'javascript:alert(1)'}).success).toBe(false);
    expect(careerSchema.safeParse({...career,sourceUrl:'bad url'}).success).toBe(false);
    expect(careerSchema.safeParse({...career,sourceKind:'external',sourceUrl:'https://example.test/careers'}).success).toBe(true);
    expect(careerSchema.safeParse({...career,sourceKind:'external',sourceVersion:'O*NET 31.0',sourceUrl:'https://example.test/careers'}).success).toBe(false);
  });
  const recommendation={careerId:'15-1252.00',title:'Fixture',sourceVersion:'O*NET 31.0',sourceUrl:'https://www.onetonline.org/link/summary/15-1252.00',score:80,skillCoverage:0,components:{riasec:80,skills:null,interests:null},contributions:[{key:'riasec',value:80,weight:1,contribution:80}],missing:['skills','interests'],gaps:[]};
  it('validates new Holland snapshots without changing support for saved hybrid runs',()=>{
    const careerRiasec={R:1,I:5,A:1,S:4,E:3,C:2};
    const run={id:'fixture',userId:1,attemptId:2,algorithmVersion:hollandRecommendationVersion,createdAt:'2026-11-23T00:00:00Z',input:{profileRevision:0,normalized:careerRiasec},items:[{...recommendation,careerRiasec,sourceKind:'internal',sourceUrl:null}]};
    expect(runSchema.safeParse(run).success).toBe(true);
    expect(runSchema.safeParse({...run,items:[recommendation]}).success).toBe(false);
    expect(runSchema.safeParse({...run,algorithmVersion:'aihn-hybrid-1.0.0',items:[recommendation]}).success).toBe(true);
  });
  it('rejects inconsistent explanation totals and unsafe provenance links',()=>{
    expect(recommendationSchema.safeParse(recommendation).success).toBe(true);
    expect(recommendationSchema.safeParse({...recommendation,score:90}).success).toBe(false);
    expect(recommendationSchema.safeParse({...recommendation,sourceUrl:'javascript:alert(1)'}).success).toBe(false);
    expect(recommendationSchema.safeParse({...recommendation,contributions:[{key:'riasec',value:70,weight:1,contribution:80}]}).success).toBe(false);
  });
  it('preserves explicit zero ratings while rejecting interests outside their self-rating scale',()=>{
    const profile={userId:71,revision:0,skills:[{skillId:'programming',level:0}],interests:null,targetCareerId:null};
    expect(profileSchema.parse(profile).skills[0]?.level).toBe(0);
    expect(profileSchema.safeParse({...profile,interests:{R:0,I:6,A:0,S:0,E:0,C:0}}).success).toBe(false);
  });
  it('requires source occupation vectors to use the documented 1 to 7 range',()=>{
    const career={id:'15-1252.00',title:'Fixture',description:'Fixture',sourceVersion:'O*NET 31.0',sourceUrl:recommendation.sourceUrl,active:true,revision:1,skills:[],riasec:{R:1,I:8,A:2,S:1,E:2,C:3}};
    expect(careerSchema.safeParse(career).success).toBe(false);
  });
});
