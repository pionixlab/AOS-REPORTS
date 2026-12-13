# 시안(sample) 예시 데이터 생성기. 저장소 루트에서 python3 tools/make_sample.py 로 실행합니다.
import json, math, random, sys
def make(slug, p, scale, seed, out, traffic=None):
    random.seed(seed)
    ups = ['2026-11-04','2026-11-11','2026-11-19','2026-11-26']
    pk = [0.9,1.0,1.35,0.7]
    daily=[]
    for d in range(1,31):
        v = scale*0.55*(1+random.uniform(-.12,.12))
        for u,k in zip(ups,pk):
            g = d-int(u[-2:])
            if g>=0: v += scale*k*1.4*math.exp(-g/2.4)
        daily.append({'d':f'2026-11-{d:02d}','views':round(v)})
    tot = sum(x['views'] for x in daily)
    def ret(drop, tail):
        r=[1.0]; 
        for i in range(1,21): r.append(max(.08, r[-1]*(1-drop/(i**.6))*random.uniform(.985,1.01)))
        r[-1]*=tail; return [round(x,3) for x in r]
    titles=['예시 제목 · 솔로랭크 하이라이트 모음','예시 제목 · 시청자 참여 내전 편집본','예시 제목 · 신규 챔피언 첫 플레이 리액션','예시 제목 · 시즌 마무리 Q&A 방송 정리']
    durs=[1122,1450,927,1265]; avp=[43.1,38.2,47.6,36.4]
    V=[]
    for i in range(4):
        views=round(scale*pk[i]*4.6*random.uniform(.95,1.05))
        V.append({'id':None,'title':titles[i],'published':ups[i],'durSec':durs[i],'views':views,'views7d':round(views*(.86 if i<3 else .97)),
          'watchHours':round(views*durs[i]*avp[i]/100/3600),'avgViewPct':avp[i],'avgViewSec':round(durs[i]*avp[i]/100),
          'likes':round(views*.034),'comments':round(views*.0048*(1.3 if i==2 else 1)),'shares':round(views*.004),
          'subsGained':round(views*.0042*(1.4 if i==2 else 1)),'ctr':[5.8,6.4,7.9,5.1][i],'retention':ret(.06+.02*(i==3),1)})
    hours=round(tot*0.12)
    monthly=[(m,f) for m,f in zip(['6월','7월','8월','9월','10월','11월'],[.62,.71,.78,.74,.85,1])]
    gained=round(tot*.0049); lost=round(gained*.23); net=gained-lost
    data={'meta':{'sample':True,'slug':slug,**p,'periodLabel':'2026년 11월','periodStart':'2026-11-01','periodEnd':'2026-11-30','sent':'2026-12-12'},
     'summary':{'headline':f"롱폼 4편이 채널 조회수를 **전월보다 {(1/.85-1)*100:.1f}%** 끌어올렸고, 3편이 이달 최고 성과를 냈습니다.",
       'takeaways':['3편(신규 챔피언 리액션)이 첫 7일 조회수, 시청 지속률, 구독 유입에서 모두 1위였습니다.','조회수 대부분이 탐색·추천에서 나왔습니다. 알고리즘 노출이 안정적으로 이어지고 있습니다.','20분이 넘는 편집본은 시청 지속률이 40% 아래로 떨어져, 길이 조정이 필요합니다.']},
     'kpis':[
       {'label':'채널 조회수','fmt':'num','value':tot,'prev':round(tot*.85),'trend':[round(tot*f) for _,f in monthly]},
       {'label':'시청 시간','fmt':'hours','value':hours,'prev':round(hours*.89),'trend':[round(hours*f*1.02) for _,f in monthly]},
       {'label':'구독자 순증','fmt':'signed','value':net,'prev':round(net*.94),'trend':[round(net*f) for _,f in monthly]},
       {'label':'평균 시청 지속률','fmt':'pct','value':41.2,'prev':41.8,'trend':[39.8,40.6,41.1,42.0,41.8,41.2]},
       {'label':'좋아요','fmt':'num','value':round(tot*.031),'prev':round(tot*.028),'trend':[round(tot*.031*f) for _,f in monthly]},
       {'label':'댓글','fmt':'num','value':round(tot*.0045),'prev':round(tot*.0041),'trend':[round(tot*.0045*f) for _,f in monthly]}],
     'videos':V,
     'channelHeadline':'롱폼을 올린 날마다 채널 조회수가 함께 뛰었습니다',
     'daily':daily,
     'monthly':[{'m':m,'views':round(tot*f),'watchHours':round(hours*f*1.02),'subsNet':round(net*f)} for m,f in monthly],
     'contentType':[{'label':'롱폼','views':round(tot*.58),'watchHours':round(hours*.81)},{'label':'쇼츠','views':round(tot*.36),'watchHours':round(hours*.07)},{'label':'라이브·기타','views':round(tot*.06),'watchHours':round(hours*.12)}],
     'topVideos':[{'title':V[2]['title'],'views':V[2]['views'],'isNew':True},{'title':V[1]['title'],'views':V[1]['views'],'isNew':True},{'title':V[0]['title'],'views':V[0]['views'],'isNew':True},
        {'title':'예시 제목 · 지난 시즌 명장면 모음 (8월 업로드)','views':round(scale*3.1),'isNew':False},{'title':V[3]['title'],'views':V[3]['views'],'isNew':True},
        {'title':'예시 제목 · 챔피언 공략 쇼츠','views':round(scale*2.2),'isNew':False},{'title':'예시 제목 · 팬미팅 비하인드 (9월 업로드)','views':round(scale*1.6),'isNew':False}],
     'traffic':traffic or [{'label':'탐색 기능','v':38.2},{'label':'추천 동영상','v':27.5},{'label':'채널 페이지','v':12.4},{'label':'YouTube 검색','v':10.9},{'label':'쇼츠 피드','v':6.3},{'label':'외부','v':4.7}],
     'searchTerms':[{'label':k,'v':round(scale*.11*w)} for k,w in zip(p['terms'],[1,.62,.48,.41,.33,.27,.22,.18,.15,.12])],
     'age':[{'label':'13–17세','v':14.8},{'label':'18–24세','v':46.2},{'label':'25–34세','v':29.1},{'label':'35–44세','v':7.4},{'label':'45세 이상','v':2.5}],
     'gender':{'male':86.4,'female':13.6},
     'devices':[{'label':'휴대폰','v':71.3},{'label':'컴퓨터','v':21.8},{'label':'TV','v':4.6},{'label':'태블릿','v':2.3}],
     'countries':[{'label':'대한민국','v':78.5},{'label':'베트남','v':5.2},{'label':'미국','v':3.9},{'label':'일본','v':2.6},{'label':'기타','v':9.8}],
     'subsHeadline':'신규 시청자가 구독으로 이어지고 있습니다',
     'subs':{'gained':gained,'lost':lost,'total':p['subsTotal'],'subscribedViewPct':34.5},
     'subsByVideo':sorted([{'label':f"{i+1}편 · {v['title']}",'v':v['subsGained']} for i,v in enumerate(V)],key=lambda x:-x['v']),
     'insights':{'good':['3편이 노출 직후 추천 유입을 크게 받아 이달 채널 성장을 이끌었습니다.','쇼츠가 조회수의 36%를 차지하며 신규 시청자 유입 통로 역할을 했습니다.'],
       'improve':['20분이 넘는 편집본은 평균 시청 지속률이 40% 아래로 떨어졌습니다.','4편은 도입 1분 안에 이탈이 많았습니다. 지속 곡선의 초반 하락이 가장 가팔랐습니다.'],
       'next':['롱폼 길이를 15~18분 중심으로 조정','도입 30초 안에 하이라이트 장면 미리보기 배치','검색어 상위 키워드를 제목과 태그에 반영','반응이 좋았던 리액션 콘텐츠를 월 1편 고정 편성']}}
    json.dump(data,open(out,'w'),ensure_ascii=False,indent=1)
make('zeka',{'player':'제카','playerEn':'ZEKA','team':'한화생명e스포츠','channel':'ZEKA','handle':'@Zeka_77','url':'https://www.youtube.com/@Zeka_77','subsTotal':12220,
  'terms':['제카','zeka','제카 아칼리','한화생명 제카','제카 하이라이트','제카 솔랭','제카 아지르','zeka 매드무비','제카 인터뷰','제카 방송']},1400,7,'sample/zeka/data.json',[{'label':'탐색 기능','v':83.0},{'label':'YouTube 검색','v':5.0},{'label':'채널 페이지','v':4.0},{'label':'추천 동영상','v':3.6},{'label':'쇼츠 피드','v':2.6},{'label':'외부','v':1.8}])
make('pyosik',{'player':'표식','playerEn':'PYOSIK','team':'농심레드포스','channel':'다표너TV','handle':'@pyosik-e8j','url':'https://www.youtube.com/@pyosik-e8j','subsTotal':13840,
  'terms':['표식','pyosik','표식 미드','표식 정글','다표너','표식 방송','표식 하이라이트','농심 표식','표식 탈리아','표식 신지드']},1450,11,'sample/pyosik/data.json')
