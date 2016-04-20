/**
 * Created by jhoffsis on 7/13/15.
 */

define([
    "marionette",
    "app/vent",
    "ui/popup",
    "ui/splash",
    "text!templates/interactions/quiz_graffiti/mainview.html",
    "text!templates/ui/popup.html"],
    function (Marionette, vent, Popup, Splash, text, popuptext) {
    return Marionette.ItemView.extend({

        template: text,

        ui: {
            //
            splashContainer: '.splash-container',
            conclusionContainer: '.conclusion-container',
            feedbackContainer: '.quiz-feedback-box',
            scenarioBox: '.quiz-scenario-container',
            questionBox: '.quiz-question-box',
            answerBox: '.quiz-answer-box',
            answerChoice: '.quiz-answer-choice.enabled',
            scrim: '.scrim-background'
        },

        events: {
            'click @ui.continueButton': 'onButtonClicked',
            'click @ui.answerChoice.enabled': 'onChoiceClicked'
        },

        initialize: function (options) {
            this.model = options.model;

            this.listenTo(this.model, 'model:update', this.onModelUpdate);
            this.listenTo(this.model, 'model:complete', this.onInteractionComplete);

        },

        onRender: function () {
            var textObj = {
                'template': popuptext,
                'showTitle': true,
                'title': '',
                'body': '',
                'buttons': [{'id': 'continue', 'label': 'Close'}],
                'containerClass': 'sign-popup'
            }
            this.feedback = new Popup(textObj);
            this.listenTo(this.feedback, 'continue:clicked', this.checkAnswer);

            this.ui.feedbackContainer.append(this.feedback.render().el);

            var finalFeedbackObj = {
                'template': popuptext,
                'showTitle': true,
                'title': '',
                'body': '',
                'buttons': [{'id': 'continue', 'label': 'Okay'}],
                'containerClass': 'sign-popup'
            }
            this.finalFeedback = new Popup(finalFeedbackObj);
            this.listenTo(this.finalFeedback, 'continue:clicked', this.onFinalFeedbackDismissed);

            this.ui.feedbackContainer.append(this.finalFeedback.render().el);

            var splashObj = {
                colors: this.model.get('colors'),
                name: this.model.get('name'),
                modulename: this.model.get('menuModel').get('moduleName').toLowerCase(),
                template: 'splash',
                elements: this.model.get('text').splash.slice(),
                buttons: [{'id': 'continue', 'label': 'Next'}],
                containerClass: 'splash-popup'
            }
            this.splash = new Splash({model: new Backbone.Model(splashObj)});
            this.ui.splashContainer.append(this.splash.render().el);
            this.listenTo(this.splash, 'splash:complete', this.showPlayers);


            if (this.model.get('text').conclusion != undefined) {
                var conclObj = {
                    colors: this.model.get('colors'),
                    name: this.model.get('name'),
                    modulename: this.model.get('menuModel').get('moduleName').toLowerCase(),
                    template: 'conclusion',
                    badge: this.model.get('menuModel').get('badge'),
                    elements: this.model.get('text').conclusion.slice(),
                    buttons: [{'id': 'continue', 'label': 'Continue'}],
                    containerClass: 'splash-popup'
                };

                this.conclusion = new Splash({model: new Backbone.Model(conclObj)});
                this.ui.conclusionContainer.append(this.conclusion.render().el);
                this.listenToOnce(this.conclusion, 'splash:complete', this.endInteraction);
            }

            this.ui.scrim.hide();
            this.ui.playerSelector.hide();

            this.constructInteraction();

            this.$win = $(document);

            TweenMax.set(this.ui.questionBox, {autoAlpha: 0.0});
            TweenMax.set(this.ui.answerChoice, {autoAlpha: 0.0});
            TweenMax.set(this.finalFeedback.$el.find('.popup-view'), {autoAlpha: 0.0});

            this.splash.$el.show();
        },

        showPlayers: function () {
            var $textbox = this.splash.$el.find('.splash-text-container'),
                $button = this.splash.$el.find('.popup-button');

            this.listenToOnce(this.splash, 'splash:complete', this.startInteraction);

            $button.html('Continue');
            $textbox.fadeOut(function () {
                $textbox.replaceWith(this.ui.playerSelector);
                this.ui.playerSelector.fadeIn();
            }.bind(this));
        },

        startInteraction: function () {
            this.splash.$el.fadeOut();

            this.feedback.$el.show();
            this.finalFeedback.$el.show();
            TweenMax.set(this.feedback.$el.find('.popup-view'), { autoAlpha: 0.0});

            TweenMax.to(this.ui.questionBox, 0.5, {autoAlpha: 0.0});
            TweenMax.to(this.ui.answerBox, 0.5, {autoAlpha: 1.0});

            this.model.reinitialize();
            this.resetAnimation();

            this.model.nextQuestion(1);

            this.trigger('mainview:activity-start');



            this.startAnimation();

            setTimeout(function () {
                this.soundPlayer.playLoop('interaction_103');
               this.sketching = false;
            }.bind(this), 3000);
        },

        onModelUpdate: function () {
            var curQuestion = this.model.curQuestion,
                $questionDiv = this.ui.questionBox.find('.content'),
                $answerDiv = this.ui.answerBox.find('.content'),
                $proto = this.$('.proto'),
                $choice, maxHeight = 0, $content;

            $answerDiv.empty();

            _.each(curQuestion.choices, function (choice, index) {
                $choice = $proto.clone();
                $choice.removeClass('proto');
                $content = $choice.find('.content');
                $content.html(choice.text)
                $choice.data('choice', choice);
                $choice.data('index', index);
                $answerDiv.append($choice);
                TweenMax.set($choice, {autoAlpha: 0.0});

            }.bind(this));

            $questionDiv.html(curQuestion.text);

            setTimeout(function () {
                TweenMax.set(this.ui.questionBox, {autoAlpha: 1.0});
                var heightOffset = this.ui.questionBox.find('.content').height() + this.ui.questionBox.position().top;
                TweenMax.set(this.ui.questionBox, {autoAlpha: 0.0});

                //TweenMax.set(this.ui.answerChoice, {autoAlpha: 0.0});
                TweenMax.set(this.ui.answerChoice, {autoAlpha: 1.0});
                this.$('.quiz-answer-choice li').each(function () {
                    maxHeight = Math.max(maxHeight, $(this).height());
                });

                this.$('.quiz-answer-choice li').height(maxHeight);

                TweenMax.set(this.ui.answerChoice, {autoAlpha: 0.0});

                this.ui.answerBox.css('top', heightOffset + 40 + 'px');
                TweenMax.to(this.ui.questionBox, 0.5, {autoAlpha: 1.0});
                TweenMax.staggerTo('.quiz-answer-choice', 0.5, {delay: 0.4, autoAlpha: 1.0}, 0.2);
            }.bind(this), 1000);

        },

        nextQuestion: function () {
            this.model.nextQuestion(1);
        },

        onChoiceClicked: function (e) {
            var $choice = $(e.currentTarget),
                choice = $choice.data('choice'),
                index = $choice.data('index'),
                feedbackObj = {
                    header: '<h2>' + choice.feedback.title + '</h2>',
                    body: '<p>' + choice.feedback.body + '</p>'
                };

            $choice.addClass('selected').removeClass('enabled');

            this.$selectedChoice = $choice;

            this.model.updateChoice(index);

            this.showFeedback(feedbackObj, 0.2);

            vent.trigger('play_sfx', 'answer_click');

        },

        onButtonClicked: function (e) {
            var $button = $(e.currentTarget),
                id = $button.attr('id'),
                dataID = $button.attr('data-id');

            // Interaction is complete
        },

        checkAnswer: function () {

            this.hideFeedback(0);

            if(this.model.isCorrect()) {
                this.animateMe();
                TweenMax.to(this.ui.questionBox, 0.5, {delay: 0.3, autoAlpha: 0.0});
                TweenMax.staggerTo('.quiz-answer-choice', 0.5, {autoAlpha: 0.0}, 0.2);
                setTimeout(function () {
                    this.model.nextQuestion(1);
                }.bind(this), 2000);
            } else {
                this.$selectedChoice.addClass('disabled').removeClass('enabled selected');
            }
        },

        showFeedback: function (content, delay) {
            delay = delay || 0;

            this.feedback.setText(content);

            var correct = this.model.isCorrect(),
                $popup = this.feedback.$el.find('.popup-view');

            TweenMax.to($popup, 0.5, {delay:delay, autoAlpha: 1.0});
            TweenMax.to(this.ui.questionBox, 0.5, {autoAlpha: 0.0});
            TweenMax.to(this.ui.answerBox, 0.5, {autoAlpha: 0.0});

            setTimeout(function () {
                vent.trigger('play_sfx', 'marquee');
                if (correct) {
                    vent.trigger('play_sfx', 'correct');
                }
            }.bind(this), delay*1000);

            if (correct) {
                $popup.removeClass('incorrect').addClass('correct');
            } else {
                $popup.removeClass('correct').addClass('incorrect');
            }

        },

        hideFeedback: function (delay) {
            
            delay = delay || 0;

            TweenMax.to(this.feedback.$el.find('.popup-view'), 0.5, {delay:delay, autoAlpha: 0.0});

            TweenMax.to(this.ui.questionBox, 0.5, {autoAlpha: 1.0});
            TweenMax.to(this.ui.answerBox, 0.5, {autoAlpha: 1.0});

            this.ui.scrim.fadeOut(300);
        },

        showFinalFeedback: function (content, delay) {

            delay = delay || 0;

            this.hideFeedback();

            this.finalFeedback.setText(content);

            var $popup = this.finalFeedback.$el.find('.popup-view');

            if (this.model.get('isWinner')) {
                this.stopAnimation();
                $popup.removeClass('incorrect').addClass('correct');
            } else {
                $popup.removeClass('correct').addClass('incorrect');
            }

            TweenMax.to($popup, 0.5, {delay:delay, autoAlpha: 1.0});

            TweenMax.to(this.ui.questionBox, 0.5, {autoAlpha: 0.0});
            TweenMax.to(this.ui.answerBox, 0.5, {autoAlpha: 0.0});

        },

        hideFinalFeedback: function (delay) {

            delay = delay || 0;

            TweenMax.to(this.finalFeedback.$el.find('.popup-view'), 0.5, {delay:delay, autoAlpha: 0.0})

            this.ui.scrim.fadeOut(300);
        },



        onInteractionComplete: function () {
            this.model.set('isWinner', true);
            this.showFinalFeedback(this.model.get('text').win);
            this.stopAnimation();
        },

        constructInteraction: function () {


        },

        onFinalFeedbackDismissed: function () {
            this.hideFinalFeedback(0);
            if (this.model.get('isWinner')) {
                this.showConclusion();
            } else {
                this.startInteraction();
            }
        },

        showConclusion: function () {
            this.conclusion.$el.fadeIn();
            this.trigger('mainview:show-conclusion');
        },

        endInteraction: function () {
            this.trigger('mainview:activity-complete');
        },

        onDestroy: function () {
            this.stopAnimation();
        }


    });

});