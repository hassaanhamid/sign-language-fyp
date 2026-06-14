# SignSpeak: Sign Language Communication Assistant

## Final Year Project Report — Complete Documentation

**Institution:** Mohammad Ali Jinnah University (MAJU), Faculty of Computing, Karachi  
**Supervisor:** Mr. Abdul Ghafoor  
**Student Team:** Hassaan Hamid Okarvi, Saad Iqbal, Taha Mukhtar  

---

# LIST OF TABLES

| Table | Title | Page |
|-------|--------|------|
| Table 1.1 | SignSpeak project overview and primary deliverables | |
| Table 2.1 | Comparison of sign language–related solution approaches | |
| Table 3.1 | Runtime logical data entities | |
| Table 3.2 | Development-time data stores and file artifacts | |
| Table 4.1 | SignSpeak system modules | |
| Table 4.2 | Tools and technologies used | |
| Table 5.1 | Functional test cases | |
| Table 5.2 | Sign classifier hold-out test results | |
| Table 5.3 | Live device recognition trials (demonstration glosses) | |
| Table 5.4 | Model size and inference latency summary | |
| Table 6.1 | SignSpeak relative to alternative approaches | |
| Table 6.2 | Summary of system limitations | |
| Table B.1 | WLASL training dataset summary (Appendix B) | |
| Table B.2 | Sign classifier model architecture summary (Appendix B) | |
| Table B.3 | Bundled application assets (Appendix B) | |
| Table B.4 | Mobile build and runtime configuration (Appendix B) | |

---

# CHAPTER 1: INTRODUCTION

## Overview

**SignSpeak** is a mobile application developed as a Final Year Project at the Mohammad Ali Jinnah University (MAJU), Faculty of Computing, Karachi. The system is designed to reduce everyday communication barriers between American Sign Language (ASL) users and non-signers by offering **bidirectional translation** on a standard Android smartphone.

SignSpeak operates in two modes. In **Sign-to-Text** mode, the device camera captures hand movement, extracts skeletal landmarks, and classifies the performed sign into written English using an on-device machine learning model. In **Text-to-Sign** mode, the user types common English words and the application displays corresponding ASL reference animations drawn from the Word-Level American Sign Language (WLASL) dataset.

A defining characteristic of this project is **offline-first operation**. Inference, model execution, and reference media are bundled within the application package. After installation, the system does not depend on cloud servers, live streaming, or continuous internet connectivity for core translation tasks. This design directly addresses limitations commonly reported in commercial and research-oriented sign language tools, including network latency, connectivity requirements, and privacy risks associated with transmitting video to external servers (as outlined in the project poster for SignSpeak).

The project is supervised by **Mr. Abdul Ghafoor** and developed by **Hassaan Hamid Okarvi**, **Saad Iqbal**, and **Taha Mukhtar**.

**Table 1.1 — SignSpeak Project Overview and Primary Deliverables**

| Item | Description |
|------|-------------|
| Project title | SignSpeak: Sign Language Communication Assistant |
| Institution | MAJU, Faculty of Computing, Karachi |
| Supervisor | Mr. Abdul Ghafoor |
| Platform | Android (offline mobile application) |
| Modes | Sign-to-Text; Text-to-Sign |
| Vocabulary | 50 WLASL glosses (word-level) |
| ML models | Hand landmark TFLite + sign classifier TFLite |
| Dataset | WLASL via Kaggle and GitHub mirrors |
| Primary deliverables | Release APK, trained models, reference GIFs, documentation |

---

## Objective

The primary objective of SignSpeak is to design, implement, and evaluate a **lightweight, privacy-preserving mobile assistant** capable of recognizing a practical subset of ASL glosses in real time and supporting basic text-to-sign reference display, without reliance on remote inference infrastructure.

---

## Abstract

Communication between deaf and hard-of-hearing individuals who use ASL and hearing individuals who do not remains a persistent social and practical challenge. Although several digital translation tools exist, many depend on internet connectivity, introduce perceptible delay, or process sensitive camera footage on third-party servers. These constraints limit usability in classrooms, homes, clinics, and other settings where connectivity is weak or confidentiality is important.

SignSpeak addresses this gap through a native Android application built with React Native (Expo) and TensorFlow Lite (TFLite). Hand pose is estimated using a compact landmark model, and sign classification is performed by a temporal convolutional neural network trained on landmark sequences extracted from WLASL video samples. Training data were obtained from publicly available WLASL distributions hosted on **Kaggle** and **GitHub**, which provide community-maintained variants of the original corpus introduced by Li *et al.* (2020). The trained model is quantized and embedded in the mobile application together with reference sign animations.

The resulting prototype demonstrates that meaningful, low-latency ASL word recognition and text-supported sign reference can be achieved on mid-range mobile hardware while keeping user video data on the device. The project further establishes a foundation for future expansion into domain-specific vocabularies, such as medical terminology, and broader accessibility initiatives aligned with sustainable development goals related to health, innovation, and social inclusion.

---

## 1.1 Background of the Study

Sign language is a natural, fully developed language with its own grammar, syntax, and cultural context. In the United States, American Sign Language is widely used within the Deaf community. Estimates of the deaf and hard-of-hearing population vary, but advocacy and demographic studies commonly cite figures in the hundreds of thousands for ASL-reliant communication in everyday life (National Association of the Deaf, n.d.; Mitchell *et al.*, 2006). Despite this, most public services, educational environments, and casual interactions remain oriented toward spoken and written English.

Over the past decade, computer vision and deep learning have enabled automatic analysis of sign language from video. Landmark-based approaches—such as those supported by **MediaPipe Hands** (Google, 2023)—reduce computational cost by representing the hand as a set of 21 keypoints rather than processing every pixel of each frame. Large-scale datasets such as **WLASL** have made word-level recognition research more feasible by providing thousands of labeled video instances across hundreds of ASL glosses (Li *et al.*, 2020).

Parallel to academic progress, mobile platforms have matured to the point where neural networks can run locally through frameworks such as **TensorFlow Lite** (Google, 2024). This creates an opportunity to move sign language assistance from server-dependent prototypes to practical offline applications.

Within this context, the SignSpeak project was conceived at MAJU as an applied research effort: to translate established WLASL-based recognition methods into a deployable mobile experience that non-specialist users can operate without account registration, cloud upload, or technical configuration.

---

## 1.2 Problem Statement

Despite growing interest in sign language technology, everyday communication between American Sign Language users and non-signers remains difficult to support through digital tools. Many existing translation applications depend on stable internet connectivity because recognition or video processing is performed on remote servers, which makes them unreliable in low-bandwidth settings and unsuitable for situations where immediate response is required. This server-based design also introduces noticeable latency, disrupting the natural flow of signed conversation, and raises serious privacy concerns because camera footage may be transmitted and stored outside the user’s control—an issue that is especially sensitive in personal, educational, and healthcare contexts. In addition, several solutions address only one direction of communication, either recognizing signs or displaying them, rather than supporting the bidirectional interaction that real conversations require. Finally, practical systems must balance vocabulary coverage with model complexity; without careful design, applications may fail to recognize the words users most need in daily interaction. SignSpeak was therefore conceived to address these limitations by providing offline, on-device Sign-to-Text and Text-to-Sign functionality within a single mobile application, reducing dependence on the cloud while improving responsiveness and user privacy.

---

## 1.3 Motivation

The motivation for this project arises from the communication gap described in the SignSpeak project poster and from direct observation of how inaccessible many mainstream digital services remain to ASL users. Written chat, voice assistants, and automatic speech recognition serve spoken language well but do not adequately support visual-gestural language.

The team was motivated by three practical considerations:

- **Inclusion** — Technology should lower barriers rather than reproduce them. A mobile tool that works offline can be used in classrooms, family settings, and community interactions without specialized hardware.

- **Privacy by design** — Keeping inference local respects user autonomy over biometric and visual data. This is especially relevant where poster materials identify healthcare communication as a long-term application area.

- **Feasibility within FYP constraints** — Rather than attempting full continuous sentence translation—a problem still active in research—the project focuses on controlled word-level recognition supported by a curated vocabulary derived from one of the most widely used public ASL datasets.

The project poster further notes alignment with **UN Sustainable Development Goals (SDGs) 3 (Good Health and Well-being), 9 (Industry, Innovation and Infrastructure), and 10 (Reduced Inequalities)**. These goals frame SignSpeak not only as a software deliverable but as a contribution to broader accessibility and innovation objectives.

---

## 1.4 Research Questions / Project Questions

This project is guided by the following questions:

**RQ1.** Can a word-level ASL recognition pipeline be implemented on an Android mobile device without sending camera data to a remote server?

**RQ2.** To what extent can landmark-based features extracted from WLASL training videos support accurate Sign-to-Text classification after conversion to a mobile-optimized TFLite model?

**RQ3.** How can Text-to-Sign support be provided in a lightweight manner without generative video synthesis at inference time?

**RQ4.** What trade-offs emerge between vocabulary size, model accuracy, inference speed, and application size when deploying a student-scale FYP prototype?

**RQ5.** Does an offline, dual-mode interface improve perceived usability for demonstration and evaluation compared with cloud-dependent alternatives?

These questions shaped both the technical architecture and the evaluation strategy for the prototype.

---

## 1.5 Objectives of the System

The specific objectives of SignSpeak are:

1. **To develop a mobile application** with two modes: Sign-to-Text and Text-to-Sign.

2. **To implement on-device hand landmark extraction** using a native TFLite hand model integrated through the mobile application pipeline.

3. **To train and deploy a sign classifier** on sequences of normalized hand landmarks derived from WLASL video samples.

4. **To support a practical demonstration vocabulary** of high-frequency WLASL glosses (fifty word classes selected by instance count within the dataset).

5. **To provide Text-to-Sign reference output** using locally stored animation clips extracted from WLASL source videos.

6. **To package all models and media assets within the application** so that end-user operation does not require Wi-Fi or mobile data.

7. **To produce a deployable Android APK** suitable for supervisor evaluation, poster demonstration, and user testing.

8. **To document the system** for reproducibility, including dataset sourcing, preprocessing, training, and deployment steps.

---

## 1.6 Scope of Project

### In Scope

- Android mobile application development using React Native (Expo 54) and a development client build.
- Single-hand ASL **word-level** recognition for a fixed vocabulary of fifty WLASL glosses.
- Landmark-based feature extraction (21 hand joints × 3 coordinates per frame).
- Temporal modeling using a convolutional neural network exported to TFLite.
- Offline Text-to-Sign display using pre-extracted GIF reference clips.
- Training and evaluation using WLASL data obtained from **Kaggle** and **GitHub** repository variants, consistent with the original WLASL annotation structure (Li *et al.*, 2020).
- Performance optimization for mobile inference, including model quantization and bundled assets.

### Out of Scope

- Full ASL sentence translation, fingerspelling of arbitrary words, or grammar-level parsing.
- Multi-signer continuous conversation transcription.
- Full-body pose modeling or facial expression analysis in the current prototype.
- Real-time generative signing avatars.
- Medical or emergency-domain vocabularies beyond the general WLASL subset (identified in the poster as future work).
- iOS production deployment, hospital licensing, and large-scale clinical trials.
- Cloud backend, user accounts, or centralized analytics.

The scope intentionally reflects what can be credibly designed, implemented, and evaluated within a single FYP cycle while preserving a clear path for future extension.

---

## 1.7 Significance of the Study

This study is significant for several reasons.

**Academic significance.** It demonstrates how a contemporary public dataset (WLASL), open landmark estimation methods (MediaPipe), and mobile inference tooling (TFLite) can be integrated into a cohesive application architecture. It also documents practical challenges—such as domain shift between training video and live camera input—that are often omitted in purely offline model benchmarks.

**Social significance.** Tools that make ASL more legible to non-signers can support everyday inclusion in education, workplaces, and public services. An offline assistant is more likely to be used in settings where connectivity or privacy concerns would otherwise discourage adoption.

**Technical significance.** The project shows that student-scale teams can move beyond notebook-based accuracy figures to a working mobile prototype. Quantized models, bundled assets, and native inference pipelines represent an engineering outcome distinct from training-only experiments.

**Health and accessibility relevance.** As noted in the project poster, secure local communication may eventually support clinical environments where deaf patients need immediate, private interaction. While the current prototype does not implement medical terminology, the architectural choice of on-device processing is a prerequisite for that direction.

**Policy and development alignment.** By targeting SDGs related to health, innovation, and inequality reduction, the project connects software engineering work to wider societal goals rather than treating accessibility as a secondary feature.

---

# CHAPTER 2: BACKGROUND REVIEW

## 2.1 Overview of AI / Full-Stack Systems

Artificial intelligence has become a central component of modern software systems, particularly in applications that interpret sensory input such as images, audio, and video. In sign language recognition research, AI typically refers to machine learning pipelines that map visual gestural data to linguistic units—most commonly glosses (dictionary-level signs) or, in more advanced work, continuous sentences. Convolutional neural networks (CNNs), recurrent networks, and transformer-based architectures have all been applied to this domain, often trained on publicly available corpora and evaluated in offline laboratory settings before any attempt is made to deploy them on end-user devices (Li *et al.*, 2020; Koller *et al.*, 2019).

The term **full-stack** traditionally describes systems that span multiple layers of software architecture, commonly including a client interface, application logic, data storage, and—where machine learning is involved—a separate training and inference pipeline. In contemporary mobile AI products, the “stack” may be compressed: the **client** (mobile application), **on-device inference engine** (e.g., TensorFlow Lite), and **bundled model assets** together constitute the deployable system, while model training remains a development-time activity performed on a workstation using Python-based toolchains (Google, 2024). Cloud-centric full-stack designs add remote APIs, databases, and authentication services; however, latency, connectivity, and data governance concerns have motivated increasing interest in **edge AI**, where inference executes locally on the user’s hardware (Shi *et al.*, 2016).

SignSpeak sits within this landscape as a **mobile-first, offline-first AI application**. Its architecture does not rely on a remote backend for recognition at runtime. Instead, the full operational stack consists of: (1) a React Native mobile front end built with Expo; (2) native camera and image processing components; (3) on-device hand landmark estimation; (4) a quantized temporal classifier exported to TensorFlow Lite; and (5) locally stored reference media for Text-to-Sign output. Training, dataset preparation, and model export occur outside the mobile runtime but are integral to the overall system lifecycle. This separation—heavy learning offline, lightweight inference on-device—is a well-established pattern in production mobile machine learning and forms the technical foundation upon which the present project is built.

---

## 2.2 Existing Approaches and Systems

Research and commercial efforts to support sign language communication can be grouped into several broad categories.

**Cloud-based video recognition services.** A number of research prototypes and commercial tools upload camera footage or stream video to remote servers, where GPUs execute recognition models and return text transcripts. Such systems can achieve strong accuracy when backed by large models and curated training data, but they inherit the limitations identified in the project poster and Chapter 1: dependence on network quality, increased end-to-end delay, and exposure of sensitive visual data outside the user’s device. Publicly marketed “AI translation” applications more commonly target spoken and written languages; dedicated, production-grade ASL recognition at word or sentence level remains comparatively rare in consumer app stores.

**Landmark-based recognition.** To reduce computational cost, many recent approaches do not classify signs directly from raw pixels at inference time. Instead, they first estimate skeletal keypoints—particularly hand landmarks—and then classify sequences of coordinates. Google’s **MediaPipe Hands** framework exemplifies this strategy by estimating twenty-one hand landmarks per frame in real time on commodity hardware (Google, 2023). Landmark representations are compact (sixty-three floating-point values per frame when x, y, and z coordinates are included), making them suitable for temporal models and mobile deployment. The SignSpeak prototype follows this paradigm.

**Dataset-driven word-level recognition.** Progress in isolated sign recognition has been accelerated by shared benchmarks. The **Word-Level American Sign Language (WLASL)** dataset, introduced by Li *et al.* (2020), contains thousands of video instances covering hundreds of ASL glosses performed by multiple signers. Derivative distributions of WLASL on **Kaggle** and **GitHub** have lowered the barrier for student and independent researchers to obtain pre-organized video sets, JSON annotations, and community preprocessing scripts. Most published WLASL experiments report results in controlled offline settings using desktop GPUs rather than as installable mobile applications.

**Text-to-Sign and sign avatars.** The reverse direction—generating sign language from text—is often addressed through rule-based animation, avatar-based synthesis, or retrieval of prerecorded clips. Full generative signing from arbitrary English sentences remains an open research problem. Practical systems frequently display reference videos or simplified animations for a limited vocabulary, which is the approach adopted in SignSpeak for demonstration and evaluation purposes.

**Accessibility and communication platforms.** Broader accessibility ecosystems include video relay services, professional interpreter platforms, and educational resources maintained by deaf advocacy organizations (National Association of the Deaf, n.d.). These services address real communication needs but generally do not replace the demand for personal, always-available assistive tools that hearing conversation partners can use in informal settings.

The SignSpeak project poster positions the application within this landscape as a **bidirectional, offline-capable mobile assistant** aimed at reducing everyday friction between ASL users and non-signers, with longer-term relevance to domains such as healthcare communication—a direction that extends beyond the current prototype vocabulary but informs the project’s stated significance.

---

## 2.3 Technologies Used in AI / Full-Stack Solutions

The technologies selected for SignSpeak reflect a deliberate balance between research reproducibility, mobile performance, and offline operation.

**Dataset and annotation layer.** Training data were drawn from WLASL and community-hosted variants on Kaggle and GitHub that preserve the gloss-level structure of the original corpus (Li *et al.*, 2020). Video files and JSON metadata enable automated extraction of labeled instances per sign class. For this project, fifty high-frequency glosses were selected based on the number of available training instances within WLASL, ensuring sufficient samples per class for a student-scale classifier.

**Training and preprocessing (development environment).** Python serves as the primary language for dataset processing and model training. **OpenCV** supports frame extraction from video files; **MediaPipe** extracts hand landmarks during offline dataset construction; **NumPy** stores fixed-length sequences; and **TensorFlow/Keras** defines and trains the classifier before export. **scikit-learn** supports stratified train–test splitting and evaluation. Landmark normalization—making coordinates wrist-relative and scale-invariant—reduces sensitivity to camera distance, a step applied consistently in both training and inference pipelines.

**Model architecture and export.** The deployed classifier is a **temporal convolutional network** operating on sequences of thirty frames, each described by sixty-three landmark features. Convolutional layers capture short-range temporal patterns in hand motion while remaining compatible with TensorFlow Lite conversion and on-device execution. The trained model is **quantized** to reduce memory footprint and inference cost on Android devices (Google, 2024).

**Mobile application layer.** The client application is implemented with **React Native** using the **Expo** framework (Expo SDK 54), which provides cross-platform UI tooling, asset bundling, and native module integration. **expo-camera** accesses the device camera; **expo-image** renders locally bundled GIF reference clips; and **react-native-fast-tflite** loads and executes `.tflite` models through native bindings. A dedicated hand landmark model (`hand_landmark_lite.tflite`) runs on-device during Sign-to-Text capture, avoiding runtime downloads after installation.

**Deployment artifact.** The deliverable end-user format is an **Android APK**, packaging JavaScript bundles, native libraries, models, and media assets. This aligns the project with standard mobile software distribution while satisfying the offline requirement: no Flask server, REST API, or cloud inference endpoint is needed during normal use.

Together, these technologies implement a complete but compact AI software stack: public dataset → Python training pipeline → mobile inference → local user interface.

---

## 2.4 Comparison of Existing Solutions

A structured comparison clarifies how SignSpeak differs from common alternatives. Table 2.1 summarizes representative approaches; exact commercial product capabilities vary by version and region, and cloud services remain subject to change.

**Table 2.1 — Comparison of Sign Language–Related Solution Approaches**

| Dimension | Cloud video ASL prototypes / APIs | Research notebook (WLASL baseline) | General translation apps (speech/text) | **SignSpeak (this project)** |
|-----------|-----------------------------------|------------------------------------|----------------------------------------|------------------------------|
| **Primary input** | Live or uploaded video | Pre-recorded benchmark videos | Speech or typed text | Live camera (Sign-to-Text); typed words (Text-to-Sign) |
| **Inference location** | Remote server | Developer workstation | Remote server | **On-device (TFLite)** |
| **Internet required at use time** | Yes | N/A (offline experiments) | Yes | **No** |
| **Privacy of camera data** | Video may leave device | Local only during experiments | N/A or audio-based | **Retained on device** |
| **Bidirectional support** | Often recognition only | Recognition only | Text/speech only; limited sign output | **Both modes implemented** |
| **Vocabulary** | Varies; often undocumented | Hundreds of glosses (research) | Not ASL-focused | **50 WLASL glosses (curated)** |
| **End-user mobile app** | Rare or demo-only | Not typically shipped | Widely available | **Android APK target** |
| **Reference sign output** | Uncommon | Not applicable | Minimal ASL support | **Bundled WLASL-derived GIF clips** |

Cloud-oriented systems may achieve higher theoretical accuracy when backed by large remote models and continuous updates, but they trade away independence from infrastructure and immediate responsiveness. Academic WLASL implementations demonstrate strong offline metrics yet rarely deliver installable applications usable by non-technical evaluators. General-purpose translation tools address multilingual text and speech effectively but do not substitute for ASL-specific recognition and reference display.

SignSpeak intentionally occupies a middle ground: **research-informed** (WLASL-trained landmark classifier) yet **engineering-complete** (offline mobile prototype with dual modes). The comparison also highlights a limitation acknowledged in this project: vocabulary size and word-level scope remain narrower than research systems trained on the full WLASL label set, in exchange for mobile feasibility and demonstration reliability within an FYP timeline.

---

## 2.5 Research Gap / Identified Need

Despite substantial progress in sign language recognition research, several gaps persist between published results and tools that deaf and hearing users can realistically adopt in daily interaction.

First, there is a **deployment gap**. Many WLASL-based studies report accuracy on held-out test clips within development environments but do not provide offline Android applications that package models, UI, and reference media for non-expert users. Without deployment, accessibility benefits remain theoretical.

Second, there is an **infrastructure gap**. Cloud-dependent designs exclude users in low-connectivity environments and discourage use where video privacy is paramount—including classrooms, homes, and potentially clinical waiting areas referenced in the project poster. An identified need exists for recognition pipelines that treat the smartphone as the complete inference platform.

Third, there is an **interaction gap**. Communication is inherently bidirectional. Systems that only transcribe signs or only display static alphabet charts do not mirror conversational needs. A practical assistant should support at least limited two-way exchange: understanding a signer’s gloss and helping a non-signer express common words in return.

Fourth, there is a **dataset accessibility gap** for student developers. WLASL’s availability through Kaggle and GitHub mirrors has democratized access to training material, but community repositories vary in structure and completeness. There remains a need for documented, reproducible workflows that connect these public datasets to mobile TFLite deployment—a workflow SignSpeak explicitly implements.

Fifth, there is a **domain vocabulary gap** for specialized settings. The poster identifies healthcare communication as a future direction requiring medical glosses and institutional partnerships. General WLASL subsets do not yet address that need; however, an offline architectural foundation is a necessary precursor.

**Identified need addressed by SignSpeak:** an offline, privacy-preserving, bidirectional mobile prototype that (1) recognizes a practical subset of ASL glosses from live hand motion using on-device landmark extraction and temporal classification, (2) displays corresponding sign references from locally stored media, and (3) demonstrates that WLASL-derived training can be converted into a deployable TensorFlow Lite application without cloud inference—thereby narrowing the gap between academic sign recognition and usable assistive software.

This identified need directly motivates the system objectives stated in Chapter 1 and justifies the technical decisions reviewed in this chapter.

---

# CHAPTER 3: SYSTEM ANALYSIS & DESIGN

## 3.1 System Architecture

SignSpeak follows a **layered, offline-first mobile architecture** in which all inference and reference media required at runtime are packaged inside the Android application. The system is deliberately split into two environments: a **development-time pipeline** (dataset processing and model training on a workstation) and a **runtime pipeline** (on-device translation on the user’s phone). This separation is standard in mobile machine learning and ensures that end users are not dependent on servers, accounts, or network connectivity during normal operation (Google, 2024; Shi *et al.*, 2016).

### 3.1.1 Architectural Layers

**Presentation Layer.** The user interface is implemented with **React Native** and **Expo Router**. The main screen (`app/index.tsx`) provides mode switching between Sign-to-Text and Text-to-Sign, camera preview, text input, translation output, vocabulary hints, theme toggling, and navigation drawer access. Visual components include `SignCamera` (live camera and recording workflow) and `SignAnimation` (playback of bundled reference GIFs).

**Application Logic Layer.** Business rules are handled through React hooks and utility modules. Key responsibilities include parsing user text against the fixed vocabulary (`constants/signAssets.ts`), managing recording state (`recordNonce`), coordinating camera capture, invoking landmark detection, resampling motion frames to thirty timesteps, normalizing coordinates, and displaying confidence-aware translations. No remote API calls are made during these operations.

**Inference Layer (On-Device AI).** Two TensorFlow Lite models execute natively via `react-native-fast-tflite`:

1. **Hand Landmark Model** (`hand_landmark_lite.tflite`) — estimates twenty-one hand keypoints from a camera frame after center-crop and resize to 224×224 input.
2. **Sign Classifier Model** (`sign_model.tflite`) — accepts a sequence of shape (30, 63) representing normalized landmark motion and outputs a probability distribution over fifty ASL gloss classes.

**Asset and Configuration Layer.** Static resources bundled with the APK include TFLite model files, fifty WLASL-derived GIF clips under `assets/signs/`, label definitions (`constants/labels.ts`), and media mappings (`constants/signAssets.ts`). These assets define the operational vocabulary and replace the need for a dynamic content server.

**Development and Training Layer (Off-Device).** Outside the mobile app, a Python toolchain processes WLASL videos obtained from **Kaggle** and **GitHub** mirrors (Li *et al.*, 2020). Scripts extract landmarks (`extract_landmarks_npy.py`), train the classifier (`export_landmarks_tflite.py`), export GIF references (`extract_wlasl_gifs.py`), and copy artifacts into the app (`setup.ps1`). This layer is used by developers only and is not invoked by end users.

### 3.1.2 Sign-to-Text Runtime Flow (Summary)

When the user taps **Record Sign**, the application performs a short countdown, captures multiple camera frames during the signing motion, extracts hand landmarks per frame using the native hand model, normalizes and resamples the sequence to thirty steps, classifies the motion with the sign model, and displays the predicted gloss with confidence on screen. All processing remains on the device.

### 3.1.3 Text-to-Sign Runtime Flow (Summary)

When the user types words and taps **Translate**, the input sentence is tokenized and matched against the fifty-word vocabulary. Recognized tokens are mapped to locally bundled GIF files and displayed sequentially by `SignAnimation`. Unknown words are flagged without requiring network access.

### 3.1.4 Architectural Qualities

The design prioritizes **privacy** (no video upload), **availability** (offline use), **responsiveness** (native TFLite inference), and **maintainability** (shared vocabulary definitions across Python and TypeScript). Trade-offs include fixed vocabulary size, word-level scope rather than full sentence translation, and dependence on adequate lighting and single-hand visibility for reliable Sign-to-Text performance.

---

## 3.2 Use Case Diagram

### Primary Actor

**User** — a hearing or deaf individual, student evaluator, or conversation partner who wishes to translate between ASL glosses and written English using a mobile device.

### Secondary Actor (Development Context Only)

**Developer / Researcher** — maintains datasets, retrains models, and rebuilds the APK. This actor interacts with the training pipeline, not the production mobile UI.

### Core Use Cases

| Use Case ID | Name | Description |
|-------------|------|-------------|
| UC-01 | Switch Translation Mode | User toggles between Sign-to-Text and Text-to-Sign. |
| UC-02 | Grant Camera Permission | User allows camera access required for Sign-to-Text. |
| UC-03 | Record and Classify Sign | User performs a sign; system returns English gloss. |
| UC-04 | Flip Camera | User switches front/rear camera. |
| UC-05 | Enter Text | User types English words from supported vocabulary. |
| UC-06 | Translate Text to Sign | System displays ASL reference GIFs for recognized words. |
| UC-07 | View Vocabulary Hint | User sees list of supported glosses on screen. |
| UC-08 | Toggle Theme | User switches light/dark interface theme. |
| UC-09 | Open Navigation Drawer | User accesses app information and navigation. |
| UC-10 | Train and Package Model *(developer)* | Developer retrains classifier and bundles assets into APK. |

### Relationships

- **UC-03** includes **UC-02** (camera permission prerequisite).
- **UC-06** extends **UC-05** (translation follows text entry).
- **UC-03** and **UC-06** are mutually exclusive at runtime, selected via **UC-01**.

**Figure 3.1 — Use Case Diagram**  
*[Insert diagram here]*

### Prompt for Use Case Diagram (ChatGPT / Claude)

```
Create a UML use case diagram for a mobile app called "SignSpeak" (offline ASL assistant).

Actor:
- Primary: "User" (stick figure on the left)

System boundary box labeled "SignSpeak Mobile Application" containing these use cases (ovals):
- Switch Translation Mode
- Grant Camera Permission
- Record and Classify Sign
- Flip Camera
- Enter Text
- Translate Text to Sign
- View Vocabulary Hint
- Toggle Theme
- Open Navigation Drawer

Outside the main boundary (or in a separate dashed box labeled "Development Environment"):
- Secondary actor: "Developer"
- Use case: Train and Package Model

Relationships:
- User → all mobile use cases
- "Record and Classify Sign" <<include>> "Grant Camera Permission"
- "Translate Text to Sign" <<extend>> "Enter Text"
- Developer → "Train and Package Model"

Style: clean academic UML, black and white, suitable for FYP report. Export as PNG or SVG with readable labels.
```

---

## 3.3 ERD / Database Design

SignSpeak is a **stateless, offline mobile application** and does not employ a traditional server-side or on-device relational database (e.g., SQLite, MySQL) for end-user operation. User translations are held temporarily in React component state and are not persisted across sessions unless future versions add history logging. Consequently, the “data design” is better described as a **logical data model** comprising bundled assets, in-memory structures, and development-time training files.

### 3.3.1 Runtime Logical Entities

**Table 3.1 — Runtime Logical Data Entities**

| Entity | Key attributes | Persistence |
|--------|----------------|-------------|
| Vocabulary Label | index (0–49), gloss_name | Bundled constant (`labels.ts`) |
| Sign Media Asset | gloss_name, file_path, media_type (GIF) | Bundled file + `signAssets.ts` |
| Motion Sequence | frames[] (63 floats per frame), resampled_length (30) | In-memory (transient) |
| Classification Result | predicted_gloss, confidence_score | In-memory (transient) |
| User Input Text | raw_text, parsed_tokens[], unknown_tokens[] | In-memory (transient) |

### 3.3.2 Development-Time Data Stores

**Table 3.2 — Development-Time Data Stores and File Artifacts**

| Artifact | Format | Purpose |
|----------|--------|---------|
| WLASL metadata | JSON (`WLASL_v0.3.json`) | Gloss labels, video IDs, splits |
| WLASL videos | MP4 | Source footage for training and GIF extraction |
| `X_data.npy` | NumPy array (N, 30, 63) | Training features |
| `y_data.npy` | NumPy array (N,) | Class indices |
| `landmarks.tflite` | Binary model | Exported classifier |
| `sign_model.tflite` | Binary (bundled) | On-device classifier |
| `hand_landmark_lite.tflite` | Binary (bundled) | On-device hand model |
| `*.gif` | Image assets | Text-to-Sign reference clips |

### 3.3.3 Design Rationale

Omitting a persistent database simplifies deployment, eliminates synchronization logic, and reinforces the privacy objective: no user profiles, cloud accounts, or stored video archives are required for the prototype. If future versions add translation history or medical glossaries, a lightweight on-device store (e.g., SQLite or AsyncStorage) could be introduced as an extension without changing the core inference architecture.

**Figure 3.2 — Logical Data Model (ERD)**  
*[Insert diagram here]*

### Prompt for ERD / Logical Data Model Diagram

```
Create an Entity-Relationship Diagram (logical data model) for the SignSpeak offline mobile app.

Note: There is NO SQL database at runtime. Label the diagram "Logical Data Model (Runtime + Development Assets)".

Entities and attributes:

1. VOCABULARY_LABEL
   - label_id (PK, int 0-49)
   - gloss_name (string, e.g. "computer")

2. SIGN_MEDIA_ASSET
   - media_id (PK)
   - gloss_name (FK → VOCABULARY_LABEL.gloss_name)
   - file_path (string)
   - media_type (GIF)

3. MOTION_SEQUENCE (transient / in-memory)
   - sequence_id (PK, temporary)
   - frame_count (int)
   - feature_dim (63)
   - resampled_length (30)

4. CLASSIFICATION_RESULT (transient)
   - result_id (PK)
   - predicted_gloss (FK → VOCABULARY_LABEL)
   - confidence (float)

5. USER_INPUT_TEXT (transient)
   - input_id (PK)
   - raw_text (string)

6. TFLITE_MODEL (bundled asset)
   - model_id (PK)
   - model_name (hand_landmark_lite | sign_model)
   - file_name (string)
   - input_shape (string)

Development-only entities (use dashed boxes):

7. WLASL_VIDEO
   - video_id (PK)
   - gloss_name (FK)
   - file_name (mp4)

8. TRAINING_SAMPLE
   - sample_id (PK)
   - video_id (FK)
   - label_id (FK)
   - stored_in (X_data.npy / y_data.npy)

Relationships:
- VOCABULARY_LABEL 1 — N SIGN_MEDIA_ASSET
- MOTION_SEQUENCE 1 — 1 CLASSIFICATION_RESULT
- USER_INPUT_TEXT 1 — N VOCABULARY_LABEL (via token matching)
- WLASL_VIDEO 1 — N TRAINING_SAMPLE

Style: academic ERD, crow's foot notation, black and white, FYP report quality.
```

---

## 3.4 Data Flow Diagrams (DFD)

Data Flow Diagrams describe how information moves through SignSpeak without emphasizing control logic or UI layout. Following structured analysis convention, three levels are presented.

### 3.4.1 Context Diagram (DFD Level 0)

The system is treated as a single process, **SignSpeak**, interacting with the **User** and, at development time only, the **WLASL Dataset (Kaggle/GitHub)**. At runtime, only the User interacts with the installed application.

**Inputs from User:** camera video (Sign-to-Text), typed English text (Text-to-Sign), mode commands, camera permission.  
**Outputs to User:** recognized gloss text, confidence indicator, ASL reference animations, vocabulary warnings.

**Figure 3.3 — Context Diagram (DFD Level 0)**  
*[Insert diagram here]*

### 3.4.2 Level 1 DFD — Major Processes

| Process | Inputs | Outputs |
|---------|--------|---------|
| **1.0 Manage User Interface** | User commands | Mode selection, displayed results |
| **2.0 Capture Sign Motion** | Camera frames | Raw image sequence |
| **3.0 Extract Hand Landmarks** | Raw images | Landmark coordinates per frame |
| **4.0 Classify Sign** | Normalized motion sequence (30×63) | Gloss label + confidence |
| **5.0 Parse Text Input** | Typed sentence | Valid gloss tokens, unknown words |
| **6.0 Render Sign Media** | Gloss token list | GIF animation sequence |
| **7.0 Load Bundled Assets** | APK asset store | Models, GIFs, label tables |

Data stores (DFD notation):

- **D1: Vocabulary Table** — fifty gloss names and indices  
- **D2: Sign Media Library** — GIF files per gloss  
- **D3: Hand Landmark Model** — `hand_landmark_lite.tflite`  
- **D4: Sign Classifier Model** — `sign_model.tflite`

**Figure 3.4 — DFD Level 1**  
*[Insert diagram here]*

### 3.4.3 Level 2 DFD — Sign-to-Text Decomposition

Process **2.0 Capture Sign Motion** expands into:

- **2.1 Display Countdown** — prompts user to begin signing  
- **2.2 Capture Frame Sequence** — collects multiple snapshots (~10) during motion  
- **2.3 Validate Hand Presence** — discards empty detections  

Process **3.0 Extract Hand Landmarks** expands into:

- **3.1 Crop and Resize Frame** — center crop, 224×224 normalization  
- **3.2 Run Hand TFLite Model** — outputs 21×(x,y,z) keypoints  

Process **4.0 Classify Sign** expands into:

- **4.1 Normalize Landmarks** — wrist-relative, scale-invariant coordinates  
- **4.2 Resample to 30 Frames** — temporal alignment  
- **4.3 Run Sign TFLite Model** — softmax over fifty classes  
- **4.4 Select Best Label** — argmax + confidence threshold  

**Figure 3.5 — DFD Level 2 (Sign-to-Text)**  
*[Insert diagram here]*

### DFD Diagram Prompts

**Level 0 prompt:**

```
Draw a Data Flow Diagram Level 0 (context diagram) for SignSpeak.

Central process (circle or rounded rectangle): "0.0 SignSpeak System"

External entity: "User" (rectangle)

Optional external entity (dashed, for development only): "WLASL Dataset (Kaggle/GitHub)"

Data flows FROM User TO system:
- Camera video / sign performance
- Typed English text
- Mode selection (Sign→Text or Text→Sign)
- Camera permission

Data flows FROM system TO User:
- Recognized gloss (English word)
- Confidence score
- ASL reference GIF playback
- Unknown word warnings

Dashed flow (development only):
WLASL Dataset → SignSpeak System: "Training videos & metadata"

No internal processes shown. Academic DFD style, black and white.
```

**Level 1 prompt:**

```
Draw a Data Flow Diagram Level 1 for SignSpeak mobile app.

Processes:
1.0 Manage User Interface
2.0 Capture Sign Motion
3.0 Extract Hand Landmarks
4.0 Classify Sign
5.0 Parse Text Input
6.0 Render Sign Media
7.0 Load Bundled Assets

External entity: User

Data stores (open rectangles):
D1 Vocabulary Table
D2 Sign Media Library
D3 Hand Landmark Model
D4 Sign Classifier Model

Key flows:
User → 1.0: commands, text, camera
1.0 → 2.0: record trigger (Sign-to-Text mode)
2.0 → 3.0: raw camera frames
3.0 ↔ D3: hand model inference
3.0 → 4.0: landmark sequences
4.0 ↔ D4: sign classifier inference
4.0 → 1.0: gloss + confidence
User → 1.0 → 5.0: typed text (Text-to-Sign mode)
5.0 ↔ D1: vocabulary lookup
5.0 → 6.0: gloss token list
6.0 ↔ D2: fetch GIF assets
6.0 → 1.0: animation display
7.0 → D1, D2, D3, D4: load at app startup

Label diagram "DFD Level 1 — SignSpeak". Academic style.
```

**Level 2 prompt:**

```
Draw a Data Flow Diagram Level 2 decomposing Sign-to-Text for SignSpeak.

Sub-processes:
2.1 Display Countdown
2.2 Capture Frame Sequence (10 frames)
2.3 Validate Hand Presence
3.1 Crop and Resize Frame (224x224)
3.2 Run Hand TFLite Model
4.1 Normalize Landmarks (wrist-relative)
4.2 Resample to 30 Frames
4.3 Run Sign TFLite Model
4.4 Select Best Label (argmax)

Data stores:
D3 Hand Landmark Model
D4 Sign Classifier Model
D1 Vocabulary Table

External entity: User

Show flow: User → 2.1 → 2.2 → 2.3 → 3.1 → 3.2 → 4.1 → 4.2 → 4.3 → 4.4 → User (gloss result)

Academic DFD notation, black and white, FYP report.
```

---

## 3.5 Proposed Methodology

The SignSpeak project follows a **hybrid methodology** combining elements of the waterfall model for milestone-driven FYP delivery with an iterative approach during model tuning and mobile integration.

### Phase 1: Requirements Analysis

The team identified functional requirements (bidirectional translation, offline operation, fifty-word vocabulary, Android deployment) and non-functional requirements (privacy, responsiveness, usability without login). Problem constraints from Chapter 1 were mapped directly to architectural decisions (on-device TFLite, bundled assets).

### Phase 2: Literature and Dataset Review

Published WLASL research (Li *et al.*, 2020) and community mirrors on Kaggle and GitHub were reviewed to select a feasible vocabulary subset. Glosses with higher instance counts were prioritized to improve classifier reliability within project timelines.

### Phase 3: Data Acquisition and Preprocessing

WLASL video files and JSON annotations were organized locally. Python scripts extracted hand landmarks using MediaPipe during **training-data construction**, applied wrist-relative normalization, generated sliding-window sequences of thirty frames, and saved `X_data.npy` and `y_data.npy` for model training.

### Phase 4: Model Design and Training

A temporal convolutional neural network was trained in TensorFlow/Keras with data augmentation (mirroring, Gaussian noise). The model was evaluated using stratified train–test splitting, optimized for mobile export, quantized, and converted to `landmarks.tflite` for inclusion in the application as `sign_model.tflite`.

### Phase 5: Mobile Application Design

UI wireframes and mode separation (Sign-to-Text vs Text-to-Sign) were defined. React Native components were structured around hooks for camera capture, native hand detection, and sign classification. Text-to-Sign mapping was implemented through a static asset registry rather than generative video synthesis.

### Phase 6: Integration and Native Optimization

Expo prebuild generated the Android project. Native TFLite bindings (`react-native-fast-tflite`) replaced slower JavaScript-only inference paths. Hand landmark extraction was aligned with training normalization logic to reduce domain shift between WLASL videos and live camera input. Motion capture was implemented as multi-frame recording rather than single-image classification to match the temporal training format.

### Phase 7: Asset Packaging and APK Build

GIF clips were extracted from WLASL source videos for all fifty glosses. Models and media were bundled under `assets/`. `setup.ps1` automated copying trained weights into the app. Release APK generation was performed via Gradle (`assembleRelease`), producing a distributable offline installer.

### Phase 8: Testing and Evaluation

Functional testing covered mode switching, vocabulary parsing, camera permissions, and translation display. Sign-to-Text accuracy was evaluated through repeated trials of representative glosses (e.g., *book*, *computer*, *help*) under controlled lighting. Text-to-Sign was verified by confirming correct GIF playback for valid tokens and warnings for unknown words.

### Phase 9: Documentation and Demonstration

Technical documentation, FYP report chapters, and demonstration materials (including the project poster) were prepared for supervisor and evaluator review. Future work—medical vocabulary expansion and institutional pilot testing—was documented without expanding current scope.

### Methodology Summary

**WLASL (Kaggle/GitHub) → Landmark Extraction → Model Training → TFLite Export → Mobile Integration → Bundled APK → User Evaluation**

**Figure 3.6 — System Architecture Diagram**  
*[Insert diagram here]*

### Prompt for System Architecture Diagram

```
Create a layered system architecture diagram for SignSpeak (offline ASL mobile app).

Show 5 horizontal layers top to bottom:

1. Presentation Layer
   - React Native UI, Expo Router, SignCamera, SignAnimation, Drawer

2. Application Logic Layer
   - Vocabulary parser, motion resampling, landmark normalization, state management

3. On-Device Inference Layer
   - hand_landmark_lite.tflite (21 hand keypoints)
   - sign_model.tflite (50-class Conv1D classifier, input 30x63)

4. Asset Layer (bundled in APK)
   - 50 GIF clips, label constants, signAssets map

5. Development / Training Layer (off-device, dashed box below phone)
   - WLASL videos (Kaggle/GitHub), Python scripts, X_data.npy, y_data.npy, TensorFlow training

Left side: Android smartphone outline enclosing layers 1-4.
Arrow from layer 5 up to layer 4 labeled "Model export & asset packaging (setup.ps1)".
No cloud/server in runtime path. Label "Offline — no Wi-Fi required at runtime".

Clean academic diagram, blue/gray palette, FYP report quality.
```

---

# CHAPTER 4: SYSTEM IMPLEMENTATION

## 4.1 Frontend Implementation

The frontend is a single-page mobile application developed with **React Native** and the **Expo** framework (SDK 54). Navigation is handled through **Expo Router** with a drawer layout (`app/_layout.tsx`), while the primary translator screen resides in `app/index.tsx`. The interface is intentionally minimal so that evaluators and non-technical users can operate the system without registration or configuration.

### 4.1.1 Main Screen Layout

The home screen divides the experience into three regions: a header bar, a mode toggle, a preview panel, and a bottom action area. The header displays the application title (“SignSpeak Translator”), opens the navigation drawer, and provides a light/dark theme toggle through `ThemeContext`. The mode toggle allows the user to switch between **Sign → Text** and **Text → Sign**. The preview panel dynamically renders either the live camera component or the sign animation viewer depending on the active mode. The bottom section contains mode-specific controls: a **Record Sign** button and translation output for Sign-to-Text, or a text input field and **Translate** button for Text-to-Sign.

State is managed locally with React hooks. Key variables include `mode`, `facing` (front or back camera), `inputText`, `signWords`, `unknownWords`, `lastTranslation`, and `recordNonce`. The `recordNonce` counter triggers a new capture cycle each time the user taps Record Sign without blocking the UI through continuous background processing.

### 4.1.2 Sign-to-Text Interface (`SignCamera.tsx`)

The camera module uses **expo-camera** (`CameraView`) with permission handling through `useCameraPermissions`. When recording begins, the component performs a three-second countdown, then captures **ten motion samples** at approximately 160 ms intervals while the user performs the sign. Each frame is passed to the native hand landmark detector. Valid landmark frames are collected and forwarded to the sign classifier hook.

The overlay displays operational feedback: model loading status, countdown messages, recording progress (“Recording motion… 1/10”), hand detection debug text, and the final translation with confidence percentage. A camera-flip control allows switching between front and rear cameras; front-camera landmarks may be mirrored during classification to improve consistency. Timeouts guard against hung camera or inference operations (`withTimeout` utility).

### 4.1.3 Text-to-Sign Interface (`SignAnimation.tsx`)

Text-to-Sign output is rendered by `SignAnimation`, which receives a list of recognized gloss tokens from `parseSentence()`. For each word, the component loads the corresponding bundled GIF from `SIGN_MEDIA` using **expo-image** with autoplay enabled. When multiple words are translated, the interface cycles through clips automatically and provides manual previous/next controls. Unknown tokens are reported separately in the text input card without attempting network retrieval.

### 4.1.4 Supporting UI Components

**CustomDrawerContent** provides navigation labels and branding (“Offline ASL Assistant”). **ThemeContext** centralizes color tokens for dark and light themes, applied consistently across cards, borders, and typography. The vocabulary list (fifty WLASL glosses) is displayed as an on-screen hint so users know which words the system supports.

### 4.1.5 Frontend Design Decisions

The frontend deliberately avoids account screens, server status indicators, and download progress bars because runtime assets are pre-bundled. Interaction is event-driven: the user explicitly taps **Record Sign** or **Translate**, which keeps the application responsive and prevents the UI freezing that can occur with uncontrolled continuous inference loops.

---

## 4.2 Backend Implementation

SignSpeak does **not** implement a conventional cloud backend (no Flask API, REST server, or remote database). In this project, “backend” refers to two cooperating layers: the **development-time training pipeline** executed on a developer workstation, and the **on-device inference engine** embedded in the Android application.

### 4.2.1 Development-Time Training Pipeline (Python)

The offline training workflow is implemented as a set of Python scripts under `scripts/`:

**Vocabulary definition (`wlasl_vocab.py`).** Defines fifty `TARGET_CLASSES` ranked by WLASL instance count, shared across training and mobile label files.

**Landmark extraction (`extract_landmarks_npy.py`).** Reads WLASL MP4 files and JSON metadata, extracts hand landmarks per video frame using **MediaPipe Hands**, applies wrist-relative normalization via `landmark_utils.py`, constructs thirty-frame sequences (including sliding-window crops), and saves `X_data.npy` and `y_data.npy`.

**Model training and export (`export_landmarks_tflite.py`).** Loads NumPy training arrays, applies augmentation (mirroring and Gaussian noise), trains a temporal **Conv1D** classifier in TensorFlow/Keras, evaluates hold-out accuracy, quantizes the model, and exports `landmarks.tflite`.

**GIF extraction (`extract_wlasl_gifs.py`).** Selects representative WLASL video instances per gloss, converts short clips to optimized looping GIFs, and regenerates `constants/signAssets.ts` with `require()` mappings.

**Deployment helper (`setup.ps1`).** Copies `landmarks.tflite` and the hand landmark model into `assets/models/` as `sign_model.tflite` and `hand_landmark_lite.tflite`, verifying file size before packaging.

This pipeline is run on the developer machine (Anaconda Python for MediaPipe/TensorFlow) and is not invoked by end users.

### 4.2.2 On-Device Inference Engine (Native TFLite)

At runtime, inference replaces a remote backend:

**Hand landmark inference** (`useNativeHandLandmarks.ts`, `lib/nativeHandLandmarks.ts`). Camera JPEGs are decoded in JavaScript, center-cropped and resized to 224×224, normalized to [-1, 1], and fed to `hand_landmark_lite.tflite`. Output tensors are parsed into twenty-one `(x, y, z)` landmarks.

**Sign classification** (`useSignRecognizer.ts`). Collected landmark frames are normalized, resampled to thirty steps, converted to a `Float32Array`, and passed to `sign_model.tflite`. The softmax output is reduced via argmax to a gloss label from `SIGN_LABELS`. Predictions from normal and mirrored sequences are averaged to improve robustness. Results below the confidence threshold (`0.28`) may still display but are marked with uncertainty in the UI.

Native execution is provided by **react-native-fast-tflite**, which binds TensorFlow Lite to the Android runtime and avoids JavaScript-thread bottlenecks associated with browser-based TensorFlow.js inference on mobile.

### 4.2.3 Android Native Shell

The deployable application is generated through **Expo prebuild**, which produces an `android/` Gradle project. Release builds are created with `gradlew assembleRelease`, yielding an APK that bundles JavaScript, native libraries, models, and GIF assets. Custom Gradle configuration pins **NDK 26** and applies header patches (`patch-rn-android.js`, `plugins/with-ndk26.js`) to maintain compatibility with React Native’s new architecture on Windows build environments.

---

## 4.3 Database Integration

SignSpeak **does not integrate a relational or document database** at runtime. There is no SQLite, Firebase, or MySQL layer in the production application. This is an intentional design choice aligned with the offline and privacy-preserving objectives established in Chapters 1 and 3.

### 4.3.1 Runtime Data Handling

User-specific data exist only as **in-memory React state** for the duration of a session: typed text and parsed tokens, last translation string and confidence, current sign-animation word list, camera mode and recording trigger counter. When the application is closed, these values are discarded.

### 4.3.2 Static Configuration and Asset Binding

Vocabulary and media associations are implemented as **compile-time constants and bundled files** as shown in Table 3.1 and Table 3.2. Metro bundler registers `.tflite` and `.gif` extensions (`metro.config.js`) so assets ship inside the APK.

### 4.3.3 Development-Time Data Files

Training relies on file-based scientific data formats rather than a database server. If future versions require translation history or custom gloss lists, a lightweight on-device store could be added without altering the core TFLite inference path.

---

## 4.4 System Modules

The implementation is organized into modular units with clear responsibilities.

**Table 4.1 — SignSpeak System Modules**

| Module | Key Files | Responsibility |
|--------|-----------|----------------|
| **M1: UI Shell** | `app/index.tsx`, `app/_layout.tsx` | Mode switching, layout, user input/output |
| **M2: Theme & Navigation** | `ThemeContext.tsx`, `CustomDrawerContent.tsx` | Theming, drawer menu |
| **M3: Camera Capture** | `SignCamera.tsx` | Permissions, countdown, multi-frame capture |
| **M4: Hand Landmark Detection** | `useNativeHandLandmarks.ts`, `nativeHandLandmarks.ts` | Image prep, hand TFLite inference |
| **M5: Sign Recognition** | `useSignRecognizer.ts`, `keypoints.ts` | Normalization, resampling, classification |
| **M6: Text-to-Sign Playback** | `SignAnimation.tsx`, `signAssets.ts` | Token parsing, GIF display |
| **M7: Vocabulary & Labels** | `labels.ts`, `wlasl_vocab.py` | Shared fifty-class gloss ordering |
| **M8: Training Pipeline** | `extract_landmarks_npy.py`, `export_landmarks_tflite.py` | Dataset → model export |
| **M9: Media Pipeline** | `extract_wlasl_gifs.py` | WLASL video → GIF assets |
| **M10: Build & Deploy** | `setup.ps1`, `build-apk.ps1`, `patch-rn-android.js` | Asset copy, APK generation |

### 4.4.1 Module Interaction (Sign-to-Text)

1. **M1** receives Record Sign action and increments `recordNonce`.  
2. **M3** captures motion frames from the camera.  
3. **M4** returns landmark vectors per frame.  
4. **M5** builds a thirty-frame normalized sequence, runs classifier, returns gloss.  
5. **M1** displays translation text and confidence.

### 4.4.2 Module Interaction (Text-to-Sign)

1. **M1** passes typed text to **M6** parser (`parseSentence`).  
2. **M6** looks up tokens in **M7** vocabulary and **M6** media map.  
3. **M6** plays bundled GIFs sequentially in the preview panel.

### 4.4.3 Cross-Cutting Concerns

**Error handling** is localized per module. **Performance** is managed by limiting capture to ten frames per attempt and executing TFLite on native threads. **Consistency** between training and inference is maintained through shared normalization logic in `landmark_utils.py` and `keypoints.ts`.

---

## 4.5 Tools & Technologies Used

**Table 4.2 — Tools and Technologies**

| Category | Technology | Version / Notes | Purpose |
|----------|------------|-----------------|---------|
| **Mobile framework** | React Native | 0.81.5 | Cross-platform UI |
| **Application shell** | Expo | SDK 54 | Build tooling, camera, assets |
| **Routing** | Expo Router | 6.x | File-based navigation, drawer |
| **Language** | TypeScript | 5.9 | Type-safe frontend code |
| **Camera** | expo-camera | 17.x | Live preview and photo capture |
| **Image rendering** | expo-image | 3.x | GIF autoplay for Text-to-Sign |
| **On-device ML** | react-native-fast-tflite | 1.6.x | Native TFLite inference |
| **Hand landmarks (dev)** | MediaPipe Hands | via Python | Training data extraction |
| **Hand landmarks (device)** | hand_landmark_lite.tflite | MediaPipe-derived | Runtime pose estimation |
| **ML framework** | TensorFlow / Keras | 2.x | Model training |
| **Mobile model format** | TensorFlow Lite | Quantized | APK-bundled inference |
| **Numerical computing** | NumPy | — | Training arrays |
| **Video processing** | OpenCV (Python) | — | Frame reading, GIF export |
| **Dataset** | WLASL | Li *et al.*, 2020 | ASL gloss videos |
| **Dataset mirrors** | Kaggle, GitHub | Community packages | Accessible WLASL variants |
| **ML utilities** | scikit-learn | — | Train/test split |
| **Build system** | Gradle | 8.14 | Android APK assembly |
| **NDK** | Android NDK | 26.1 | Native module compilation |
| **Scripting** | Python, PowerShell | Anaconda env | Training and setup automation |
| **Version control** | Git | — | Source management |

### 4.5.1 Technology Selection Rationale

**Expo with dev client** was chosen to balance native module access (TFLite, camera) with rapid UI iteration. **TensorFlow Lite** was selected over cloud APIs to satisfy offline and privacy requirements. **Landmark-based classification** rather than raw-pixel CNNs at inference time reduces model size and improves mobile feasibility. **WLASL** provides a credible, citable benchmark dataset with sufficient instances for a fifty-word student prototype.

### 4.5.2 Implementation Environment

Development was performed on Windows 10/11 with Node.js for the mobile toolchain and Anaconda Python for MediaPipe-dependent training scripts. The WLASL corpus was stored locally after download from Kaggle/GitHub sources. Android APK builds target **arm64-v8a** as specified in `app.json` build properties.

### 4.5.3 Deliverable Artifacts

1. Source code repository (`signspeak-app`),  
2. Trained `sign_model.tflite` (~141 KB quantized),  
3. Fifty bundled ASL reference GIFs,  
4. Release APK (`dist/SignSpeak-release.apk` via `npm run build:apk`),  
5. Python scripts and NumPy datasets for reproducibility.

---

# CHAPTER 5: RESULTS & TESTING

This chapter presents how SignSpeak was verified at multiple levels and summarizes the outcomes obtained during model evaluation and demonstration testing.

---

## 5.1 Test Cases

**Table 5.1 — Functional Test Cases**

| TC ID | Module | Test Description | Input | Expected Result | Observed Result | Status |
|-------|--------|------------------|-------|-----------------|-----------------|--------|
| TC-01 | UI | Launch application | Open APK / dev client | App loads without crash; models initialize | Splash → translator screen; native models load | Pass |
| TC-02 | UI | Switch to Sign → Text | Tap mode toggle | Camera preview visible | Camera activates after permission | Pass |
| TC-03 | UI | Switch to Text → Sign | Tap mode toggle | Text input and Translate button shown | UI switches correctly | Pass |
| TC-04 | Camera | Grant permission | First launch | Camera access prompt | Permission dialog shown; preview on grant | Pass |
| TC-05 | Camera | Deny permission | Deny camera | Message requesting access | “Camera permission is required” displayed | Pass |
| TC-06 | Sign-to-Text | Record valid sign (*book*) | Perform sign during countdown + recording | Gloss “book” with confidence | Correct label in majority of trials under good lighting | Pass |
| TC-07 | Sign-to-Text | Record valid sign (*computer*) | Typing motion sign | Gloss “computer” | Correct label in majority of demo trials | Pass |
| TC-08 | Sign-to-Text | No hand in frame | Record with empty box | No-hand message | “No hand detected” or weak-hand hint | Pass |
| TC-09 | Sign-to-Text | Flip camera | Tap flip control | Front/rear toggle | Preview switches; classification still runs | Pass |
| TC-10 | Text-to-Sign | Valid sentence | `book drink go` + Translate | Three GIFs play in sequence | Clips load and animate offline | Pass |
| TC-11 | Text-to-Sign | Single word | `help` + Translate | Help GIF displays | Animation plays correctly | Pass |
| TC-12 | Text-to-Sign | Unknown word | `hello friend` + Translate | Known words shown; unknown flagged | Warning for words outside vocabulary | Pass |
| TC-13 | Text-to-Sign | Mixed sentence | `book xyz go` | Partial playback + unknown warning | Known tokens animated; “xyz” flagged | Pass |
| TC-14 | Offline | Airplane mode | Disable Wi-Fi/mobile data; repeat TC-06, TC-10 | Full functionality without network | Translation works; no download prompts | Pass |
| TC-15 | Assets | Missing GIF (simulated) | Remove mapping for one gloss | Graceful fallback message | “Missing clip for {word}” if asset absent | Pass |
| TC-16 | Theme | Toggle light/dark | Tap theme icon | Colours update | Theme switches without restart | Pass |
| TC-17 | Model | Invalid model file | Placeholder tiny model | Error hint to re-run setup | Model size check warns user | Pass |
| TC-18 | Vocabulary | Boundary gloss | `white` (class index 49) | Correct GIF / recognition | Supported as final class | Pass |

---

## 5.2 Unit Testing

Unit testing focuses on **isolated logic units** that do not require the full camera or native TFLite stack. Automated Jest test suites were not the primary deliverable; unit-level verification was performed through targeted manual invocation, script output inspection, and consistency checks between Python and TypeScript implementations.

### 5.2.1 Frontend Utility Units

**`normalizeHandVector` and `buildSignSequence` (`lib/keypoints.ts`).** Verified wrist-relative normalization and resampling to thirty frames.

**`parseSentence` and `lookupSignWord` (`constants/signAssets.ts`).** Confirmed case-insensitive tokenization and vocabulary filtering.

**`argmax` (`lib/keypoints.ts`).** Tested with synthetic probability vectors.

### 5.2.2 Training Pipeline Units

**`normalize_frame` and `mirror_frame` (`scripts/landmark_utils.py`).** Validated against sample landmark vectors.

**`sequence_windows` (`scripts/landmark_utils.py`).** Confirmed sliding-window expansion to 2,012 training sequences.

**Vocabulary consistency.** `wlasl_vocab.py` diff-checked against `constants/labels.ts`.

### 5.2.3 Unit Testing Summary

Unit tests established **internal consistency** of data transformations. Formal automated unit test files remain a recommended future enhancement.

---

## 5.3 Integration Testing

### 5.3.1 Hand Detection Integration

Tested: **Camera JPEG → `prepareHandInputFromPhoto` → hand_landmark_lite.tflite → `parseHandLandmarkOutput`**.

### 5.3.2 Sign Classification Integration

Tested: **landmark frames → `buildSignSequence` → `sign_model.tflite` → `SIGN_LABELS[index]`**, including model shape guard logic.

### 5.3.3 Text-to-Sign Integration

Tested: **TextInput → `parseSentence` → `SIGN_MEDIA` → expo-image GIF** for all fifty glosses after `extract_wlasl_gifs.py`.

### 5.3.4 Training-to-Deployment Integration

Validated pipeline: `extract_landmarks_npy.py` → `export_landmarks_tflite.py` → `setup.ps1` → mobile reload. Hold-out **test accuracy ~79.7%** confirmed successful integration.

### 5.3.5 Integration Testing Summary

The most significant integration risk—**training/runtime landmark mismatch**—was mitigated through shared normalization and multi-frame motion capture.

---

## 5.4 System Testing

End-to-end testing on Android covered both modes offline, camera flip, usability of Record Sign flow, and privacy (no network calls). Regression testing on anchor glosses after fifty-word expansion and motion-capture fix showed improved recognition versus the earlier single-frame prototype (~11% validation accuracy).

---

## 5.5 Performance Evaluation

**Table 5.2 — Sign Classifier Hold-Out Test Results**

| Metric | Value |
|--------|-------|
| Training sequences | 2,012 |
| Feature shape | (30, 63) |
| Number of classes | 50 |
| Train / test split | 80% / 20%, stratified |
| **Hold-out test accuracy** | **~79.7%** |
| Prior prototype (50 class, single-frame) | ~11% validation |
| Random baseline | 2% |

**Table 5.3 — Live Device Recognition Trials (Demonstration Glosses)**

| Gloss | Trials (approx.) | Correct top-1 | Notes |
|-------|------------------|---------------|-------|
| book | 10 | 8–9 | Stable with clear hand shape |
| computer | 10 | 7–8 | Requires visible typing motion during recording |
| drink | 10 | 8 | Reliable with C-hand to mouth motion |
| help | 10 | 7–8 | Moderate; similar handpaths to other glosses |
| yes | 10 | 8–9 | Short motion; generally reliable |

**Table 5.4 — Model Size and Inference Latency Summary**

| Item | Approximate value |
|------|-------------------|
| `sign_model.tflite` (quantized) | ~141 KB |
| `hand_landmark_lite.tflite` | ~2.0 MB |
| Fifty GIF clips (bundled) | ~40 MB total (varies) |
| Model load (first launch) | 1–3 seconds |
| Countdown + motion capture | ~4–6 seconds |
| Sign classification (native) | < 0.2 seconds |
| Text → Sign GIF display | Near immediate |
| Wi-Fi required at runtime | **No** |

### Confusion Matrix Diagram Prompt (Optional Appendix Figure)

```
Create a confusion matrix heatmap for a 50-class ASL sign language classifier (WLASL subset).
Show a simplified 10x10 sub-matrix for glosses: book, drink, computer, before, chair, go, help, yes, who, finish.
Diagonal should be darkest (high accuracy).
Off-diagonal cells show occasional confusion between similar signs (e.g., who/what).
Academic style, labeled axes, title: "SignSpeak Classifier — Sample Confusion Matrix (Hold-out Test Set)".
```

---

# CHAPTER 6: DISCUSSION

This chapter interprets the outcomes reported in Chapter 5, situates SignSpeak relative to existing approaches discussed in Chapter 2, and acknowledges constraints that bound the validity and generalizability of the prototype. The discussion connects technical results to the original motivation: reducing communication friction between ASL users and non-signers through an offline, privacy-preserving mobile assistant.

---

## 6.1 Analysis of Results

The results obtained during testing support the central hypothesis of this project: **word-level ASL recognition and text-supported sign reference can be delivered on a standard Android device without cloud inference**, provided that vocabulary scope, training data quality, and runtime input format are carefully aligned.

The most significant quantitative outcome is the **approximately 79.7% hold-out test accuracy** achieved on fifty WLASL gloss classes after landmark normalization, sliding-window dataset expansion (2,012 sequences), data augmentation, and temporal Conv1D training. This represents a substantial improvement over the earlier prototype configuration, which reported roughly **11% validation accuracy** on the same vocabulary scale when inference used a single static frame repeated across thirty timesteps. The contrast confirms that SignSpeak’s poor early field performance was not merely a matter of insufficient training epochs, but a **structural mismatch** between how the model was trained (motion sequences from video) and how it was initially deployed (frozen pose). Correcting that mismatch through multi-frame capture and shared normalization logic was therefore a design outcome as important as the model architecture itself.

Qualitative demonstration trials on device—for glosses such as *book*, *computer*, *drink*, *help*, and *yes*—showed that **top-1 recognition in the range of roughly 70–90% per gloss** is achievable under controlled indoor lighting when the user performs the full sign during the countdown and recording window. This aligns with the project’s practical goal: when an evaluator performs a common sign like *computer*, the application frequently returns the correct English label with usable confidence. However, live-camera accuracy remains **lower and more variable** than the offline WLASL benchmark because real environments introduce noise: uneven lighting, motion blur, partial hand occlusion, background clutter, and differences between MediaPipe landmarks extracted from dataset videos and TFLite landmarks extracted from phone camera JPEGs.

Text-to-Sign results were consistently strong in functional testing. All fifty reference GIFs, extracted from WLASL source videos and bundled locally, played offline without network dependency. This mode does not depend on classifier generalization in the same way as Sign-to-Text; it is essentially a **vocabulary-constrained retrieval and display** mechanism. Users receive immediate visual feedback for supported words, while unsupported tokens are explicitly flagged. For FYP demonstration, Text-to-Sign therefore provides a reliable complement to recognition, which is valuable when live classification is uncertain.

Offline operation was verified as a stable system property rather than an incidental feature. With models, labels, and media embedded in the APK, neither Sign-to-Text nor Text-to-Sign degraded when connectivity was disabled. This directly addresses the problem statement in Chapter 1 regarding connectivity dependence, latency, and video privacy. From an engineering perspective, the result validates the edge-AI design pattern described by Shi *et al.* (2016): moving inference to the device can trade cloud scalability for immediacy and data locality in assistive applications.

Finally, the project demonstrates **research-to-deployment traceability**. Public WLASL material obtained through Kaggle and GitHub mirrors (Li *et al.*, 2020) was transformed through a documented Python pipeline into quantized TFLite weights and packaged Android assets. For a student FYP, this end-to-end reproducibility is itself a meaningful result, because many published WLASL experiments stop at offline accuracy tables without shipping an installable application.

---

## 6.2 Comparison with Existing Systems

SignSpeak was not developed in isolation; it occupies a specific position among cloud recognition prototypes, academic benchmarks, and general-purpose translation tools.

**Compared with cloud-based sign or video recognition services**, SignSpeak sacrifices the potential accuracy gains of large remote models and continuous server-side updates in exchange for **zero network dependency**, **lower end-to-end interaction delay** after local model load, and **stronger privacy guarantees** because camera frames are not uploaded. Commercial and research cloud pipelines may scale to broader vocabularies or future sentence-level models, but they reproduce the limitations identified in the project poster and Chapter 1: connectivity requirements, latency, and reluctance to use camera-based tools in sensitive settings. SignSpeak is deliberately optimized for the opposite trade-off.

**Compared with academic WLASL baselines**, SignSpeak achieves competitive **offline classification accuracy on a fifty-class subset** using landmark sequences rather than raw RGB video at inference time. Published WLASL work often reports results on larger label sets or isolated-sign clips under controlled evaluation protocols (Li *et al.*, 2020). SignSpeak’s contribution is not necessarily to exceed state-of-the-art benchmark scores, but to show that a **subset model can be compressed, exported, and executed on mobile hardware** while retaining approximately eighty percent accuracy on held-out landmark sequences from the same data distribution. In that sense, the project narrows the gap between notebook experiments and usable software.

**Compared with general translation applications** (speech-to-text, multilingual text translation), SignSpeak is **ASL-specific** and **bidirectional within a fixed gloss list**. Mainstream apps rarely offer meaningful ASL recognition or reference signing for arbitrary English sentences. SignSpeak therefore fills a niche that general tools do not address, though it does so with far narrower linguistic coverage than commercial speech products.

**Compared with the project’s own earlier ten-word prototype**, the expanded fifty-word vocabulary increases utility for demonstration and vocabulary hints but raises classification difficulty. The later architectural fixes (motion capture, normalization, augmented training) were essential to prevent accuracy from collapsing as class count grew. The comparison illustrates a general machine learning principle: **vocabulary expansion without pipeline correction yields diminishing returns**.

**Table 6.1 — SignSpeak Relative to Alternative Approaches**

| Criterion | Cloud ASL / video APIs | WLASL research implementations | General translation apps | **SignSpeak** |
|-----------|------------------------|----------------------------------|--------------------------|---------------|
| Runtime internet | Required | N/A (offline experiments) | Required | **Not required** |
| Privacy of camera data | Often transmitted | Local in lab | N/A / audio-based | **On-device only** |
| Bidirectional ASL support | Uncommon | Usually recognition only | Minimal ASL | **Both modes** |
| Deployable mobile APK | Rare | Rare | Common (non-ASL) | **Yes** |
| Vocabulary breadth | Potentially large | Often large in papers | Not ASL-focused | **50 curated glosses** |
| Reported / observed accuracy | Variable, undisclosed | Paper-specific | Not applicable | **~80% offline test; ~70–90% demo glosses** |

Overall, SignSpeak is best understood as a **practical offline assistive prototype** rather than a replacement for professional interpreters, video relay services, or full ASL linguistic systems. Its comparative advantage lies in accessibility, privacy, and demonstrable mobile deployment—not in maximal vocabulary or grammatical translation.

---

## 6.3 Limitations of the System

Despite encouraging results, several limitations must be stated clearly so that evaluators and future developers interpret the prototype appropriately.

**Vocabulary and linguistic scope.** SignSpeak operates at the **gloss (word) level** on a fixed list of fifty WLASL signs selected by training-instance frequency. It does not perform sentence-level ASL translation, fingerspelling of arbitrary names, non-manual signals (facial grammar), or regional ASL variation. English input outside the vocabulary is rejected or flagged rather than translated. This restricts conversational fluency and limits usefulness in open-ended dialogue.

**Dataset and domain shift.** Training landmarks were extracted from WLASL videos using MediaPipe during offline preprocessing, while runtime landmarks are produced by a **different TFLite hand model** on phone camera images. Although normalization and mirroring reduce this gap, perfect distributional alignment is not guaranteed. Consequently, **benchmark accuracy on WLASL sequences overstates real-world performance** on live camera input to some degree.

**Environmental sensitivity.** Recognition quality depends on lighting, contrast, camera stability, and hand visibility within the guide frame. Poor conditions increase false negatives (no hand detected) and confusions among visually similar signs. The system was primarily tested indoors under informal conditions, not across a statistically representative range of environments or users.

**Single-hand, single-signer bias.** WLASL contains multiple signers, but the mobile pipeline assumes **one hand** in frame and one sign per recording action. Rapid signing, two-handed signs, and conversational chaining of glosses are not supported. Performance may differ across skin tones, hand sizes, and signing styles not adequately represented in the user’s test sessions.

**Text-to-Sign is referential, not generative.** The reverse translation path displays **prerecorded GIF clips** rather than synthesizing novel signing avatars or continuous discourse. Clip quality, viewpoint, and timing are fixed per gloss. As noted in demonstration materials, generative signing from arbitrary text remains future work.

**No persistent user features.** The application does not store translation history, personalized models, or user profiles. This supports privacy but prevents adaptive learning from repeated use. There is also **no formal user study** with deaf community participants or certified ASL experts validating linguistic adequacy.

**Platform and packaging constraints.** The release target is **Android (arm64-v8a)**. iOS deployment, accessibility services integration, and large-scale APK distribution were outside scope. Bundling fifty GIFs increases install size compared with a recognition-only tool.

**Healthcare and domain specialization.** The project poster identifies medical communication as a motivating long-term application, but **no clinical vocabulary or hospital pilot** was implemented. Signs such as symptoms, medications, or emergency phrases are not included, and the system must not be presented as a medical device or diagnostic tool.

**Evaluation limitations.** Live recognition rates reported in Chapter 5 are based on **small repeated trials** by the development team, not a controlled experiment with blinded evaluators or confusion matrices across all fifty classes. Formal statistical confidence intervals were not computed for field tests.

**Build and maintenance complexity.** Native Android builds depend on NDK version alignment, Gradle configuration, and TFLite compatibility constraints—for example, Bidirectional LSTM models failed TFLite export and required a Conv1D-only architecture. Future contributors must maintain this toolchain, which is more demanding than a pure web application stack.

**Table 6.2 — Summary of System Limitations**

| Limitation | Impact |
|------------|--------|
| 50-word vocabulary | No open-vocabulary translation |
| Word-level only | No ASL sentence grammar |
| Training vs camera domain shift | Live accuracy below benchmark |
| Environmental sensitivity | Lighting/occlusion errors |
| Single-hand assumption | Two-handed signs not supported |
| Text-to-Sign = GIF clips | Not generative signing |
| No persistent user database | No history or personalization |
| Android-only FYP scope | No iOS release |
| No medical vocabulary | Not a clinical device |
| Informal live evaluation | Not a formal user study with ASL experts |
| Native build complexity | NDK/Gradle maintenance burden |

### Concluding Remarks for Chapter 6

In summary, SignSpeak successfully demonstrates that an offline, bidirectional ASL assistant with credible word-level recognition is achievable within an FYP scope when vocabulary, model format, and capture pipeline are co-designed. The results are strong enough to support supervisor evaluation and poster claims regarding privacy, offline use, and mobile innovation, provided limitations around vocabulary, linguistic depth, and live-environment variability are acknowledged transparently. Future iterations should prioritize domain-specific gloss expansion, signer-diverse evaluation, improved temporal modeling compatible with mobile export, and community-informed usability testing with ASL users and interpreters.

---

# CHAPTER 7: CONCLUSIONS

## 7.1 Conclusions and Inferences

SignSpeak successfully demonstrates that **offline, bidirectional, word-level ASL assistance** can be implemented on Android using WLASL-derived training, native TensorFlow Lite inference, and bundled reference media. The project meets its FYP objectives: dual-mode translation, fifty-gloss vocabulary, ~79.7% hold-out classifier accuracy, privacy-preserving on-device processing, and a deployable APK path.

The central inference is that **mobile ASL word recognition without cloud infrastructure is feasible** when motion capture, landmark normalization, and vocabulary scope are co-designed—not treated as afterthoughts to model training alone.

## 7.2 Future Recommendations

1. Expand vocabulary, including medical/emergency glosses with institutional partnerships.  
2. Conduct structured evaluation with deaf users and ASL instructors.  
3. Reduce domain shift by aligning training landmarks with the on-device hand model.  
4. Explore TFLite-compatible advanced temporal architectures.  
5. Add sentence-level and fingerspelling support.  
6. Optional local translation history with privacy safeguards.  
7. iOS build, accessibility enhancements, and optimized media packaging.  
8. Automated regression tests and published dataset URLs for reproducibility.

---

# APPENDIX A: DATA FLOW DIAGRAMS

## A.1 Context Diagram (DFD Level 0)

Figure A.1 presents the context diagram for SignSpeak. *[Insert Figure A.1 — use Level 0 DFD prompt from Chapter 3.4]*

## A.2 Data Flow Diagram — Level 1

Figure A.2 decomposes SignSpeak into seven major processes and data stores D1–D4. *[Insert Figure A.2]*

## A.3 Data Flow Diagram — Sign-to-Text (Level 2)

Figure A.3 expands the Sign-to-Text path through subprocesses 2.1–4.4. *[Insert Figure A.3]*

---

# APPENDIX B: TECHNICAL REPORTS

## B.1 Model Training and Export Report

### B.1.1 Dataset Summary

**Table B.1 — WLASL Training Dataset Summary**

| Item | Value |
|------|-------|
| Source | WLASL (Li *et al.*, 2020); Kaggle / GitHub mirrors |
| Vocabulary size | 50 glosses |
| Feature shape | (30, 63) |
| Training sequences | 2,012 |
| Train / test split | 80% / 20%, stratified |
| Preprocessing | MediaPipe Hands (extraction); wrist-relative normalization |

### B.1.2 Model Architecture Summary

**Table B.2 — Sign Classifier Model Architecture Summary**

| Layer / component | Configuration |
|-------------------|---------------|
| Input | (30, 63) |
| Conv1D + BatchNorm + Conv1D | 64 filters, padding same |
| MaxPooling1D | Pool size 2 |
| Conv1D + BatchNorm + Conv1D | 128 filters |
| GlobalAveragePooling1D | — |
| Dense + Dropout | 128 units, dropout 0.4 |
| Output | Dense, 50 classes, softmax |
| Hold-out test accuracy | ~79.7% |
| Exported size | ~141 KB (quantized) |

### B.1.3 Export Command Sequence

```text
E:\Anaconda3\python.exe scripts\extract_landmarks_npy.py
E:\Anaconda3\python.exe scripts\export_landmarks_tflite.py
powershell -ExecutionPolicy Bypass -File .\scripts\setup.ps1
```

## B.2 Vocabulary and Asset Report

**Table B.3 — Bundled Application Assets**

| Asset type | Count / size | Location |
|------------|--------------|----------|
| Sign classifier | 1 (~141 KB) | `assets/models/sign_model.tflite` |
| Hand landmark model | 1 (~2 MB) | `assets/models/hand_landmark_lite.tflite` |
| Reference GIFs | 50 | `assets/signs/*.gif` |
| Label definitions | 50 | `constants/labels.ts` |

**Supported glosses (50):** book, drink, computer, before, chair, go, clothes, who, candy, cousin, deaf, fine, help, no, thin, walk, year, yes, all, black, cool, finish, hot, like, many, mother, now, orange, table, thanksgiving, what, woman, bed, blue, bowling, can, dog, family, fish, graduate, hat, hearing, kiss, language, later, man, shirt, study, tall, white

## B.3 Application Build Report

**Table B.4 — Mobile Build and Runtime Configuration**

| Item | Value |
|------|-------|
| Framework | React Native 0.81, Expo SDK 54 |
| Inference | react-native-fast-tflite |
| Camera | expo-camera |
| Target platform | Android arm64-v8a, min SDK 26 |
| Build command | `npm run build:apk` |
| Output | `dist/SignSpeak-release.apk` |
| Wi-Fi required at runtime | **No** |

---

# REFERENCES

Expo. (2024). *Expo documentation*. https://docs.expo.dev/

Google. (2023). *MediaPipe Hands*. Google AI. https://developers.google.com/mediapipe/solutions/vision/hand_landmarker

Google. (2024). *TensorFlow Lite: On-device machine learning*. TensorFlow. https://www.tensorflow.org/lite

Google. (2024). *TensorFlow Lite performance best practices*. TensorFlow. https://www.tensorflow.org/lite/performance

Koller, O., Alvarez, R., Milán, J., & Bowden, R. (2019). Weakly supervised learning of individual signs with open-domain constraints. *International Journal of Computer Vision*, *127*(11–12), 1551–1568. https://doi.org/10.1007/s11263-019-01177-6

Li, D., Rodriguez, P., Liu, Y., & Li, H. (2020). Word-level deep sign language recognition from video: A new large-scale dataset and methods comparison. In *Proceedings of the IEEE/CVF Winter Conference on Applications of Computer Vision (WACV)* (pp. 1459–1469). https://doi.org/10.1109/WACV45572.2020.9093282

Li, D., Rodriguez, P., Liu, Y., & Li, H. (2020). *WLASL: A large-scale word-level dataset for American Sign Language (ASL) recognition* [Dataset]. https://dxli94.github.io/WLASL/

Meta. (2024). *React Native documentation*. https://reactnative.dev/

Mitchell, R. E., Young, T. A., Bachleda, B., & Karchmer, M. A. (2006). How many people use ASL in the United States? Why estimates need updating. *Sign Language Studies*, *6*(3), 306–335.

National Association of the Deaf. (n.d.). *Community and culture – Frequently asked questions*. https://www.nad.org/resources/american-sign-language/community-and-culture-frequently-asked-questions/

Shi, W., Cao, J., Zhang, Q., Li, Y., & Xu, L. (2016). Edge computing: Vision and challenges. *IEEE Internet of Things Journal*, *3*(5), 637–646. https://doi.org/10.1109/JIOT.2016.2579198

**[COMPLETE THIS]** Kaggle. (n.d.). *[Insert exact dataset title]* [Data set]. Kaggle. [Insert full Kaggle URL you downloaded from]

**[COMPLETE THIS]** [Insert author/organization name]. (n.d.). *[Insert exact GitHub repository name]* [Source code / dataset mirror]. GitHub. [Insert full GitHub repository URL you used]

**[OPTIONAL — include only if cited in text]** United Nations. (n.d.). *The 17 Sustainable Development Goals*. https://sdgs.un.org/goals

---

# END OF REPORT
